import {
  APIError,
  ValidationError,
  commitTransaction,
  initTransaction,
  killTransaction,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type Endpoint,
  type PayloadRequest,
} from "payload";
import type { Committee } from "@/payload-types";
import { compareTerms, termAddress } from "../lib/committee";
import { claimRecords, isWriteConflict } from "./assets";
import { checkAssets, publishNewAssets, refreshWebsite, withdrawUnusedAssets } from "./publishing";

const BUSY = "Another change to the committees is being saved. Please try again in a moment.";
const conflict = (message: string) => new APIError(message, 409, null, true);

/** The ID of the committee in office, if one has been chosen. */
export async function currentCommitteeId(req: PayloadRequest) {
  const { committee } = await req.payload.findGlobal({ slug: "current-committee", depth: 0, req });
  return committee ? String(typeof committee === "object" ? committee.id : committee) : null;
}

/** The public record, never a draft. */
const readLive = async (req: PayloadRequest, id: string) => {
  const record = await req.payload.db.findOne<Committee>({ collection: "committees", req, where: { id: { equals: id } } });
  return record?._status === "published" && !record.deletedAt ? record : null;
};

/** The place of every committee, as the database has it. */
type Place = Pick<Committee, "_status" | "deletedAt" | "endYear" | "id" | "shown" | "slug" | "slugFixed" | "startYear" | "title">;
const placeSelect = { _status: true, deletedAt: true, endYear: true, shown: true, slug: true, slugFixed: true, startYear: true, title: true } as const;

/**
 * Decides which published committees the website shows: the one in office and
 * those whose term is not later. The others wait, and their files stay private.
 *
 * Runs inside the transaction of every save and every transition, so what is
 * shown, which files are public and who is in office always change together.
 * The files of the committee being saved (`saved`) are left to publishing.ts.
 */
async function settlePlaces(req: PayloadRequest, saved?: string) {
  const currentId = await currentCommitteeId(req);
  const all = (await req.payload.db.find<Place>({ collection: "committees", pagination: false, req, select: placeSelect, sort: "createdAt" })).docs;
  const live = all.filter((doc) => doc._status === "published" && !doc.deletedAt);
  const current = live.find((doc) => doc.id === currentId);
  const taken = new Set(all.map((doc) => doc.slug));
  const appeared: string[] = [];
  const left: string[] = [];

  for (const doc of live) {
    const shown = Boolean(current) && compareTerms(doc, current!) <= 0;
    const slug = addressFor(doc, taken);
    // The address of the committee in office is not in use yet, so it may still follow a correction of the years.
    const slugFixed = Boolean(doc.slugFixed || (shown && doc !== current));
    if (shown === doc.shown && slug === doc.slug && slugFixed === Boolean(doc.slugFixed)) continue;
    // `updatedAt: null` leaves the date alone. Written to the public record only, so no version is added.
    try {
      await req.payload.db.updateMany({
        collection: "committees",
        data: { shown, slug, slugFixed, updatedAt: null },
        req,
        returning: false,
        where: { id: { equals: doc.id } },
      });
    } catch (err) {
      // Two first publications of the same years at the same moment: the unique index lets one of them have the address.
      if (isWriteConflict(err) || (err as { code?: number }).code === 11000) throw conflict(BUSY);
      throw err;
    }
    if (shown !== Boolean(doc.shown) && doc.id !== saved) (shown ? appeared : left).push(doc.id);
  }

  const { flattenedFields: fields } = req.payload.collections.committees.config;
  const read = async (ids: string[]) =>
    ids.length ? (await req.payload.db.find<Committee>({ collection: "committees", pagination: false, req, where: { id: { in: ids } } })).docs : [];
  for (const doc of await read(appeared)) {
    try {
      await checkAssets(req, fields, doc, { collection: "committees" });
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      throw conflict(`“${doc.title}” cannot appear on the website yet. ${err.data.errors.map((error) => error.message).join(" ")}`);
    }
    await publishNewAssets(req, fields, doc);
  }
  for (const doc of await read(left)) await withdrawUnusedAssets(req, fields, doc, null);
}

/** Keeps a fixed address. Any other follows the years, with a number if another committee has the same. */
function addressFor({ slug, slugFixed, ...term }: Place, taken: Set<string | null | undefined>) {
  const years = termAddress(term)!;
  if (slug && (slugFixed || slug === years || slug.replace(/-no-\d+$/, "") === years)) return slug;
  let address = years;
  for (let n = 2; taken.has(address); n++) address = `${years}-no-${n}`;
  taken.add(address);
  return address;
}

/**
 * - current: in office
 * - former: in the Hall of Fame
 * - waiting: published, but its term is later than the current one, so shown nowhere
 * - unchosen: published, but no committee is in office yet, so shown nowhere
 * - private: not published
 */
export type Standing = "current" | "former" | "private" | "unchosen" | "waiting";

export const standingOf = (committee: Committee, isLive: boolean, current: Committee | null): Standing => {
  if (!isLive) return "private";
  if (!current) return "unchosen";
  if (current.id === committee.id) return "current";
  return compareTerms(committee, current) > 0 ? "waiting" : "former";
};

export type StandingReply = {
  standing: Standing;
  current: { id: string; title: string; staysVisible: boolean } | null;
  /** Former committees that would leave the Hall of Fame, because their terms are later than this one's. */
  hides: string[];
  /** Its address in the Hall of Fame, once that can no longer change. */
  address?: string;
};

/** What the panel in the editor shows. */
const getStanding: Endpoint = {
  path: "/:id/standing",
  method: "get",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const id = String(req.routeParams?.id);
    const { docs } = await req.payload.find({
      collection: "committees",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      select: { endYear: true, slug: true, slugFixed: true, startYear: true, title: true },
      where: { _status: { equals: "published" } },
    });
    const live = docs as Committee[];
    const currentId = await currentCommitteeId(req);
    const current = live.find((doc) => doc.id === currentId) ?? null;
    const committee = live.find((doc) => doc.id === id);
    const later = (doc: Committee) => Boolean(committee) && compareTerms(doc, committee!) > 0;
    return Response.json({
      standing: committee ? standingOf(committee, true, current) : "private",
      current: current && { id: current.id, title: current.title ?? "", staysVisible: !later(current) },
      hides: live
        .filter((doc) => doc.id !== id && doc.id !== currentId && later(doc) && standingOf(doc, true, current) === "former")
        .map((doc) => doc.title ?? ""),
      address: (committee?.slugFixed && committee.slug) || undefined,
    } satisfies StandingReply);
  },
};

/**
 * Puts a published committee in office: the one reference changes, and with it
 * which committees and photographs the website shows. No committee is published,
 * unpublished or edited, and drafts stay drafts.
 *
 * The request names the committee it expects to replace, as the administrator
 * saw it. First every published committee is written to, which MongoDB lets only
 * one transaction do at a time. So two transitions, or a transition and an
 * unpublishing, can never both succeed on outdated information.
 */
const makeCurrent: Endpoint = {
  path: "/:id/make-current",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const id = String(req.routeParams?.id);
    const { replaces } = ((await req.json?.().catch(() => null)) ?? {}) as { replaces?: string | null };
    if (replaces === undefined) throw new APIError("Say which committee is being replaced.", 400, null, true);

    const ours = await initTransaction(req);
    if (!ours) throw new Error("The database is not using transactions, so the committee cannot be changed safely.");
    try {
      await claimRecords(req, { collection: "committees", where: { _status: { equals: "published" } } }, BUSY);
      const next = /^[a-f\d]{24}$/i.test(id) ? await readLive(req, id) : null;
      if (!next) throw conflict("Publish this committee first. Only a published committee can be the current one.");
      if ((await currentCommitteeId(req)) !== replaces) {
        throw conflict("The current committee has changed in the meantime. Reload this page to see it, then decide again.");
      }
      if (replaces !== id) {
        await req.payload.updateGlobal({ slug: "current-committee", data: { committee: id }, depth: 0, req });
        await settlePlaces(req);
        await refreshWebsite(req);
      }
      await commitTransaction(req);
      return Response.json({ message: `${next.title} is now the current committee.` });
    } catch (err) {
      await killTransaction(req);
      throw isWriteConflict(err) ? conflict(BUSY) : err;
    }
  },
};

export const committeeEndpoints = [getStanding, makeCurrent];

const KEEP = "This is the current executive committee, so it must stay on the website. Make another committee the current one first.";

/**
 * Before a save. It is refused with a clear message while a transition is being
 * saved. Publishing holds every published committee, as a transition does,
 * because both decide which committees are shown.
 *
 * The place of a committee is always taken from the public record, so that an
 * old draft or a restored version cannot bring back an old address.
 */
export const guardCommittee: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const id = operation === "update" ? originalDoc.id : undefined;
  const itself = id ? [{ id: { equals: id } }] : [];
  const publishes = (data._status ?? originalDoc?._status) === "published";
  const held = publishes ? [...itself, { _status: { equals: "published" } }] : itself;
  if (held.length) await claimRecords(req, { collection: "committees", where: { or: held } }, BUSY);
  const record = id ? await req.payload.db.findOne<Committee>({ collection: "committees", req, where: { id: { equals: id } } }) : null;
  return { ...data, shown: record?.shown ?? false, slug: record?.slug ?? undefined, slugFixed: record?.slugFixed ?? false };
};

/**
 * After a save. One that would take the committee in office offline, by
 * unpublishing it or moving it to the trash, is undone. Otherwise the places of
 * all committees are settled again, because its years may have changed.
 */
export const settleSavedCommittee: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  const live = await readLive(req, doc.id);
  if (operation === "update" && !live && (await currentCommitteeId(req)) === doc.id) throw conflict(KEEP);
  if (live && doc._status === "published") await settlePlaces(req, doc.id);
  return doc;
};
export const keepCurrentRecord: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if ((await currentCommitteeId(req)) === id) throw conflict(KEEP);
};
