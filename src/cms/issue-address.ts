import { APIError, ValidationError, type AfterErrorHook, type CollectionBeforeChangeHook, type PayloadRequest, type Where } from "payload";
import type { Publication } from "@/payload-types";
import { issueAddress, issueTitle } from "../content/publications";
import { claimRecords, isWriteConflict } from "./assets";

const BUSY = "Another publication is being saved. Please try again in a moment.";

const UNFINISHED = "unfinished-";

/** Another save, at the same moment, has changed this record or taken this address. */
export const isTaken = (err: unknown) => isWriteConflict(err) || (err as { code?: number }).code === 11000;

/** When two people enter the same new volume at once, the database refuses the second. This says so in words. */
export const explainConflict: AfterErrorHook = ({ error }) =>
  isTaken(error) ? { response: { errors: [{ message: BUSY }] }, status: 409 } : undefined;

/** Another issue that has this volume: on the website, in a draft, or in the trash. */
async function findSameVolume(req: PayloadRequest, address: string, id: unknown) {
  const where: Where = { and: [{ slug: { equals: address } }, ...(id ? [{ id: { not_equals: id } }] : [])] };
  const args = { collection: "publications", depth: 0, limit: 1, pagination: false, req, trash: true, where } as const;
  const [record] = (await req.payload.find(args)).docs;
  return record ?? (await req.payload.find({ ...args, draft: true })).docs[0];
}

/**
 * Names an issue after its series and volume, and keeps every address it has had.
 *
 * There is one issue per volume. When a wrong volume is corrected, the address
 * follows it, and the old address leads to the new one. That ends only if the
 * issue that really has the old volume is entered: the address is then its own.
 *
 * Former addresses are taken from the public record, so that an old draft or a
 * restored version cannot lose them.
 */
export const manageIssue: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  const issue = { ...originalDoc, ...data } as Publication;
  const slug = issueAddress(issue);
  const id = operation === "update" ? originalDoc.id : undefined;
  if (id) await claimRecords(req, { collection: "publications", where: { id: { equals: id } } }, BUSY);
  const record = id ? await req.payload.db.findOne<Publication>({ collection: "publications", req, where: { id: { equals: id } } }) : null;

  if (slug && !issue.deletedAt) {
    const other = await findSameVolume(req, slug, id);
    if (other) {
      const message = other.deletedAt
        ? "This volume is in the trash. Restore it there, or delete it permanently."
        : `This volume already exists: ${other.title || "an unfinished draft"}. Open that one, or correct its number first.`;
      throw new ValidationError({ collection: collection.slug, errors: [{ message, path: "volume" }], req }, req.t);
    }
  }

  const former = new Set(record?.formerSlugs ?? []);
  if (record?.firstPublishedAt && record.slug && !record.slug.startsWith(UNFINISHED)) former.add(record.slug);
  if (slug) former.delete(slug);
  // The database wants a different value for each, also while there is no volume yet.
  const names = { formerSlugs: [...former], slug: slug ?? (record?.slug?.startsWith(UNFINISHED) ? record.slug : UNFINISHED + crypto.randomUUID()) };

  // `updatedAt: null` leaves the date alone.
  const write = (where: Where, values: Partial<typeof names>) =>
    req.payload.db.updateMany({ collection: "publications", data: { ...values, updatedAt: null }, req, returning: false, where });
  try {
    // The record of an issue that is not public would otherwise keep the volume of its first draft, and block it for others.
    if (record && (record._status !== "published" || data._status === "published") && record.slug !== names.slug) {
      await write({ id: { equals: id } }, names);
    }
    // An address belongs to one issue only, also as a former one.
    if (slug && data._status === "published") {
      const where: Where = { formerSlugs: { in: [slug] } };
      const { docs } = await req.payload.db.find<Publication>({ collection: "publications", pagination: false, req, where });
      for (const other of docs) {
        if (other.id !== id) await write({ id: { equals: other.id } }, { formerSlugs: other.formerSlugs?.filter((address) => address !== slug) });
      }
    }
  } catch (err) {
    if (isTaken(err)) throw new APIError(BUSY, 409, null, true);
    throw err;
  }
  return { ...data, ...names, title: issueTitle(issue) ?? "Unfinished issue" };
};
