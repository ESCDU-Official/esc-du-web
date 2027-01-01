import { APIError, ValidationError, type AfterErrorHook, type CollectionBeforeChangeHook, type CollectionConfig, type PayloadRequest, type Where } from "payload";
import type { DigestEdition, Publication, Summit } from "@/payload-types";
import { editionAddress, editionTitle } from "../content/digest";
import { issueAddress, issueTitle } from "../content/publications";
import { isSummitNumber, summitAddress, summitTitle } from "../content/summits";
import { claimRecords, isWriteConflict } from "./assets";
import { refusal, type Reason } from "./refusal";

const UNFINISHED = "unfinished-";

/** Another save, at the same moment, has changed this record or taken this address. */
export const isTaken = (err: unknown) => isWriteConflict(err) || (err as { code?: number }).code === 11000;

type Numbered = Publication | DigestEdition | Summit;
/** Any item of a collection with a `takenField`. */
type Keeper = { _status?: string | null; deletedAt?: string | null; id: string; taken?: string[] | null };
/** Something that only one item can have, whether it is public, a draft or in the trash. */
export type OnlyOnce<T> = { key: (item: T) => string | undefined; label: string; path: string; exists: (title: string) => string; inTrash: string };
type Rules<T extends Numbered> = {
  collection: "monthly-digest" | "publications" | "summits";
  /** Its address and its title, once what they are made of is known. */
  address: (item: T) => string | undefined;
  title: (item: T) => string | undefined;
  untitled: string;
  /** The field at which a second one is refused. */
  path: string;
  /** For the notice, which then gives the reason itself. */
  notice?: { label: string; text: string };
  busy: string;
  inTrash: string;
  exists: (title: string) => string;
  /**
   * For a collection with a `takenField`. The public record then holds the keys of
   * both the public item and its latest draft, and the database allows each key
   * once. So two drafts that are saved at the same moment cannot share one either.
   */
  onlyOnce?: OnlyOnce<T>[];
};

/** Another item that has this address: on the website, in a draft, or in the trash. */
async function findSame(req: PayloadRequest, collection: Rules<Numbered>["collection"], address: string, id: unknown) {
  const where: Where = { and: [{ slug: { equals: address } }, ...(id ? [{ id: { not_equals: id } }] : [])] };
  // All of them have the few fields that are read here.
  const args = { collection: collection as "publications", depth: 0, limit: 1, pagination: false, req, trash: true, where } as const;
  const [record] = (await req.payload.find(args)).docs;
  return record ?? (await req.payload.find({ ...args, draft: true })).docs[0];
}

/** Refuses what another item already has, and gives the keys that this one holds from now on. */
async function takeKeys<T extends Keeper>(req: PayloadRequest, collection: string, rules: OnlyOnce<T>[], item: T, record: T | null, publishing: boolean) {
  const keysOf = (of: T) => rules.flatMap(({ key }) => key(of) ?? []);
  const reasons: Reason[] = [];
  if (!item.deletedAt) {
    for (const { exists, inTrash, key, label, path } of rules) {
      const own = key(item);
      if (!own) continue;
      const [other] = (
        await req.payload.find({
          collection: collection as "summits",
          depth: 0,
          limit: 1,
          pagination: false,
          req,
          select: { deletedAt: true, title: true },
          trash: true,
          where: { and: [{ taken: { in: [own] } }, ...(record ? [{ id: { not_equals: record.id } }] : [])] },
        })
      ).docs;
      if (other) reasons.push({ label, message: other.deletedAt ? inTrash : exists(other.title || "an unfinished draft"), path });
    }
  }
  if (reasons.length) throw refusal(collection, reasons, req);
  // While a draft waits over a public item, both keep what they have.
  const keys = new Set([...keysOf(item), ...(record?._status === "published" && !publishing ? keysOf(record) : [])]);
  const before = record?.taken?.find((key) => key.startsWith(UNFINISHED));
  return keys.size ? [...keys].sort() : [before ?? UNFINISHED + crypto.randomUUID()];
}

/**
 * Names an item after its number or its month, and keeps every address it has had.
 *
 * There is one item for each. When a wrong number is corrected, the address
 * follows it, and the old address leads to the new one. That ends only if the
 * item that really has the old number is entered: the address is then its own.
 *
 * Former addresses are taken from the public record, so that an old draft or a
 * restored version cannot lose them.
 */
function manageAddress<T extends Numbered>({ address, busy, collection: slugOfCollection, exists, inTrash, notice, onlyOnce, path, title, untitled }: Rules<T>): Pick<NonNullable<CollectionConfig["hooks"]>, "afterError"> & {
  name: CollectionBeforeChangeHook;
} {
  const collectionSlug = slugOfCollection as "publications";

  const name: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
    const issue = { ...originalDoc, ...data } as T;
    const slug = address(issue);
    const id = operation === "update" ? originalDoc.id : undefined;
    if (id) await claimRecords(req, { collection: collectionSlug, where: { id: { equals: id } } }, busy);
    const record = id ? await req.payload.db.findOne<Publication>({ collection: collectionSlug, req, where: { id: { equals: id } } }) : null;

    const publishing = data._status === "published";
    const taken = onlyOnce && (await takeKeys(req, slugOfCollection, onlyOnce, issue as T & Keeper, record as (T & Keeper) | null, publishing));
    if (slug && !issue.deletedAt && !onlyOnce) {
      const other = await findSame(req, slugOfCollection, slug, id);
      if (other) {
        const message = other.deletedAt ? inTrash : exists(other.title || "an unfinished draft");
        if (notice) throw refusal(collection.slug, [{ label: notice.label, message, notice: other.deletedAt ? inTrash : notice.text, path }], req);
        throw new ValidationError({ collection: collection.slug, errors: [{ message, path }], req }, req.t);
      }
    }

    const former = new Set(record?.formerSlugs ?? []);
    if (record?.firstPublishedAt && record.slug && !record.slug.startsWith(UNFINISHED)) former.add(record.slug);
    if (slug) former.delete(slug);
    // The database wants a different value for each, also while there is no number yet.
    const names = { formerSlugs: [...former], slug: slug ?? (record?.slug?.startsWith(UNFINISHED) ? record.slug : UNFINISHED + crypto.randomUUID()) };

    // `updatedAt: null` leaves the date alone.
    const write = (where: Where, values: Partial<typeof names>) =>
      req.payload.db.updateMany({ collection: collectionSlug, data: { ...values, updatedAt: null }, req, returning: false, where });
    try {
      // The record of an item that is not public would otherwise keep the number of its first draft, and block it for others.
      if (record && (record._status !== "published" || publishing) && record.slug !== names.slug) {
        await write({ id: { equals: id } }, names);
      }
      if (record && taken && taken.join() !== [...((record as unknown as Summit).taken ?? [])].sort().join()) {
        await write({ id: { equals: id } }, { taken } as object);
      }
      // An address belongs to one item only, also as a former one.
      if (slug && publishing) {
        const where: Where = { formerSlugs: { in: [slug] } };
        const { docs } = await req.payload.db.find<Publication>({ collection: collectionSlug, pagination: false, req, where });
        for (const other of docs) {
          if (other.id !== id) await write({ id: { equals: other.id } }, { formerSlugs: other.formerSlugs?.filter((former) => former !== slug) });
        }
      }
    } catch (err) {
      if (isTaken(err)) throw new APIError(busy, 409, null, true);
      throw err;
    }
    return { ...data, ...names, ...(taken && { taken }), title: title(issue) ?? untitled };
  };

  /** When two people enter the same new one at once, the database refuses the second. This says so in words. */
  const explain: AfterErrorHook = ({ error }) => (isTaken(error) ? { response: { errors: [{ message: busy }] }, status: 409 } : undefined);
  return { afterError: [explain], name };
}

/**
 * The same care for a collection whose items have no number, but must not share
 * something else, such as a file. Needs a `takenField` and an `assetClaimField`.
 */
export function keepApart<T extends Keeper>(collection: "books" | "resources", rules: OnlyOnce<T>[], busy: string): CollectionBeforeChangeHook {
  return async ({ data, operation, originalDoc, req }) => {
    const id = operation === "update" ? originalDoc.id : undefined;
    const query = { collection, where: { id: { equals: id } } };
    if (id) await claimRecords(req, query, busy);
    const record = id ? await req.payload.db.findOne<T>({ ...query, req }) : null;
    const taken = await takeKeys(req, collection, rules, { ...originalDoc, ...data } as T, record, data._status === "published");
    if (record && taken.join() !== [...(record.taken ?? [])].sort().join()) {
      try {
        // `updatedAt: null` leaves the date alone.
        await req.payload.db.updateMany({ ...query, data: { taken, updatedAt: null }, req, returning: false });
      } catch (err) {
        if (isTaken(err)) throw new APIError(busy, 409, null, true);
        throw err;
      }
    }
    return { ...data, taken };
  };
}

export const volumes = manageAddress<Publication>({
  collection: "publications",
  address: issueAddress,
  title: issueTitle,
  untitled: "Unfinished issue",
  path: "volume",
  busy: "Another publication is being saved. Please try again in a moment.",
  inTrash: "This volume is in the trash. Restore it there, or delete it permanently.",
  exists: (title) => `This volume already exists: ${title}. Open that one, or correct its number first.`,
});

export const editions = manageAddress<DigestEdition>({
  collection: "monthly-digest",
  address: editionAddress,
  title: editionTitle,
  untitled: "Unfinished edition",
  path: "month",
  notice: { label: "Month", text: "This month already has an edition of this type. Open that one, or correct the month, the year or the type." },
  busy: "Another edition is being saved. Please try again in a moment.",
  inTrash: "The edition of this month and type is in the trash. Restore it there, or delete it permanently.",
  exists: (title) => `This month already has an edition of this type: ${title}. Open that one, or correct the month, the year or the type.`,
});

export const summits = manageAddress<Summit>({
  collection: "summits",
  address: summitAddress,
  title: summitTitle,
  untitled: "Unfinished Summit",
  path: "year",
  busy: "Another Summit is being saved. Please try again in a moment.",
  inTrash: "The Summit of this year is in the trash. Restore it there, or delete it permanently.",
  exists: (title) => `This year already has a Summit: ${title}. Open that one, or correct the year.`,
  onlyOnce: [
    {
      key: (summit) => summitAddress(summit) && `year-${summitAddress(summit)}`,
      label: "Year",
      path: "year",
      inTrash: "The Summit of this year is in the trash. Restore it there, or delete it permanently.",
      exists: (title) => `This year already has a Summit, the ${title}. Open that one, or correct the year.`,
    },
    {
      key: (summit) => (isSummitNumber(summit.number) ? `number-${summit.number}` : undefined),
      label: "Number",
      path: "number",
      inTrash: "The Summit with this number is in the trash. Restore it there, or delete it permanently.",
      exists: () => "Another Summit already has this number. Open that one, or correct the number.",
    },
  ],
});
