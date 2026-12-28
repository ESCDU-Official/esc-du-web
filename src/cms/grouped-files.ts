import { APIError, type CollectionSlug, type PayloadRequest, type Where } from "payload";
import { isWriteConflict, type AssetReference } from "./assets";

/*
 * Publishes or withdraws many files in one transaction, with a fixed number of
 * database requests.
 *
 * WHY. Payload saves one document at a time, and each save takes eight or nine
 * requests. MongoDB cancels a transaction after 60 seconds, so with a distant
 * database about forty photographs were the most that could be published
 * together.
 *
 * HOW. Every file still goes through Payload's own update: its hooks, its
 * validation, its access fields and its version are all Payload's. Only the
 * storage underneath is different. What the updates read is fetched beforehand
 * for all files together, and what they write is collected and sent together at
 * the end, in the transaction of the save that caused it. So nothing is written
 * before every file has been accepted.
 *
 * WHAT IT RELIES ON, all checked with Payload 3.97 and its MongoDB adapter:
 * - an update by ID reads with `findOne` and `findVersions` and writes with
 *   `updateOne`, `createVersion`, `deleteVersions` and, for edit locks, `deleteMany`
 * - `db.collections` and `db.versions` are Mongoose models, `db.sessions` holds
 *   the transactions, and a version has the fields `parent`, `latest`, `autosave`,
 *   `version`, `createdAt` and `updatedAt`
 * - a field of a type in `PLAIN` is stored just as the hooks see it
 *
 * WHEN SOMETHING IS DIFFERENT, files are saved one at a time as Payload does it,
 * which is slower but not wrong, and the server's log says why, once:
 * - before anything is done, if the fields or the models are not as expected
 * - in the middle, if an update asks for something this file does not know. What
 *   was collected is then written first, once, and the database answers the rest.
 * If that write fails, the whole save is undone. Nothing is ever tried twice, and
 * nothing is written, in either way, without an open transaction.
 *
 * AFTER AN UPDATE OF PAYLOAD, or a new kind of field on Media or Documents:
 * compare with the ordinary way of saving, as described in the README of the
 * testing workspace ("Grouped publishing"), and look for the warnings below.
 */

type Doc = Record<string, unknown> & { id: string };
type Version = { id?: string; latest?: boolean; parent: string; updatedAt: string; version: Record<string, unknown> };
type FileCollection = AssetReference["collection"];
type Status = "draft" | "published";
type Args = Record<string, unknown> & { collection?: string; data?: Record<string, unknown>; id?: unknown; page?: number; sort?: unknown; where?: Where };
/** The parts of Mongoose that are used here. */
type Session = { inTransaction: () => boolean };
type Model = { bulkWrite: (operations: unknown[], options: unknown) => Promise<{ insertedCount: number; matchedCount: number }> };
type Models = { collections?: Record<string, Model | undefined>; sessions?: Record<number | string, Session | undefined>; versions?: Record<string, Model | undefined> };

const LOCKS = "payload-locked-documents";
const PLAIN = new Set(["checkbox", "date", "email", "number", "radio", "select", "text", "textarea"]);
const copy = <T,>(value: T): T => structuredClone(value);

/** Reasons that the log already has. The only thing here that outlives a request. */
const reported = new Set<string>();
/** `reason` names a field or a function, never a value. */
function report(req: PayloadRequest, reason: string) {
  if (reported.has(reason)) return;
  reported.add(reason);
  req.payload.logger.warn(`Files are published one at a time, which is slow for many files: ${reason}. See cms/grouped-files.ts.`);
}

/** Whether `doc` fits a filter. `undefined` for a filter that is not understood. */
function fits(doc: Record<string, unknown>, where: Where | undefined): boolean | undefined {
  let all = true;
  for (const [key, rule] of Object.entries(where ?? {})) {
    if (key === "and" && Array.isArray(rule)) {
      for (const part of rule) {
        const one = fits(doc, part);
        if (one === undefined) return undefined;
        all &&= one;
      }
      continue;
    }
    if (key === "or" || typeof rule !== "object" || rule === null) return undefined;
    const value = key.split(".").reduce<unknown>((at, name) => (at as Record<string, unknown> | undefined)?.[name], doc);
    for (const [operator, wanted] of Object.entries(rule)) {
      if (operator === "equals") all &&= wanted === value;
      else if (operator === "exists") all &&= (value !== undefined && value !== null) === (wanted === true || wanted === "true");
      else return undefined;
    }
  }
  return all;
}

/** The one value that `key` must have, in a filter that is a plain list of conditions. */
function required(where: Where | undefined, key: string): unknown {
  for (const [name, rule] of Object.entries(where ?? {})) {
    if (name === "and" && Array.isArray(rule)) {
      for (const part of rule) {
        const found = required(part, key);
        if (found !== undefined) return found;
      }
    } else if (name === key && rule && typeof rule === "object" && "equals" in rule) return rule.equals;
  }
}

/**
 * The database models of a collection and the transaction of this request, or why
 * files cannot be grouped. Without an open transaction nothing is saved, in either
 * way: a failure could then leave some of the files public.
 */
async function prepare(req: PayloadRequest, collection: FileCollection) {
  const { config, db } = req.payload;
  const { collections, sessions, versions } = db as unknown as Models;
  const records = collections?.[collection];
  const history = versions?.[collection];
  if (typeof records?.bulkWrite !== "function" || typeof history?.bulkWrite !== "function" || !sessions) return "the database adapter is not the expected one";
  const session = sessions[String(await req.transactionID)];
  if (!session?.inTransaction()) throw new Error("There is no open database transaction, so the files cannot be changed safely.");
  if (config.localization) return "the website has several languages";
  const { flattenedFields } = req.payload.collections[collection].config;
  const field = flattenedFields.find((field) => !PLAIN.has(field.type) || ("hasMany" in field && field.hasMany) || ("localized" in field && field.localized));
  if (field) return `the field "${field.name}" of ${collection} is of a kind that is not supported`;
  return { history, records, session };
}

async function setStatus(req: PayloadRequest, collection: FileCollection, ids: string[], status: Status) {
  const { payload } = req;
  const { db } = payload;
  const update = (on: typeof payload, id: string) => on.update({ collection, id, data: { _status: status }, depth: 0, req });

  const models = await prepare(req, collection);
  if (typeof models === "string") {
    report(req, models);
    for (const id of ids) await update(payload, id);
    return;
  }

  // ——— Read: everything the updates will ask for ———
  const wanted = new Set(ids);
  const documents = new Map<string, Doc>();
  for (const doc of (await db.find<Doc>({ collection, pagination: false, req, where: { id: { in: ids } } })).docs) documents.set(String(doc.id), doc);
  const newest = { collection, limit: 0, pagination: false, req, sort: "-updatedAt" } as const;
  const latest = new Map<string, Version>();
  const { docs } = await db.findVersions<Doc>({ ...newest, where: { and: [{ parent: { in: ids } }, { latest: { equals: true } }] } });
  for (const version of docs as unknown as Version[]) if (!latest.has(String(version.parent))) latest.set(String(version.parent), version);
  // The dates of all versions of each file, the newest first, to keep no more than the allowed number.
  const dates = new Map<string, string[]>(ids.map((id) => [id, []]));
  const history = await db.findVersions<Doc>({ ...newest, select: { parent: true, updatedAt: true }, where: { parent: { in: ids } } });
  for (const version of history.docs as unknown as Version[]) dates.get(String(version.parent))?.push(version.updatedAt);

  // ——— Collect: what the updates write ———
  const changed = new Map<string, Record<string, unknown>>();
  const added: { createdAt: string; parent: string; updatedAt: string; version: Record<string, unknown> }[] = [];
  const expired: { parent: string; updatedAt: string }[] = [];
  const unlocked: string[] = [];

  async function write({ history, records, session }: Exclude<typeof models, string>) {
    const options = { ordered: true, session, timestamps: false };
    if (unlocked.length) {
      // As in Payload: edit locks are no part of the transaction.
      const where: Where = { and: [{ "document.relationTo": { equals: collection } }, { "document.value": { in: unlocked } }] };
      await db.deleteMany({ collection: LOCKS as CollectionSlug, where });
    }
    if (changed.size) {
      const { matchedCount } = await records.bulkWrite(
        [...changed].map(([id, values]) => ({ updateOne: { filter: { _id: id }, update: { $set: values } } })),
        options,
      );
      if (matchedCount !== changed.size) throw new Error("A file has disappeared while it was being saved.");
    }
    if (added.length) {
      const last = new Map(added.map((version) => [version.parent, version]));
      const { insertedCount } = await history.bulkWrite(
        [
          // First the old ones, so that a new one is never among them.
          { updateMany: { filter: { latest: true, parent: { $in: added.map(({ parent }) => parent) } }, update: { $unset: { latest: 1 } } } },
          ...added.map((version) => ({ insertOne: { document: { autosave: false, ...(last.get(version.parent) === version && { latest: true }), ...version } } })),
          ...expired.map(({ parent, updatedAt }) => ({ deleteMany: { filter: { parent, updatedAt: { $lte: updatedAt } } } })),
        ],
        options,
      );
      if (insertedCount !== added.length) throw new Error("The history of a file could not be saved.");
    }
  }
  /** Set once. Whoever needs it waits for the same one, so nothing can be written twice. */
  let written: Promise<void> | undefined;
  const writeOnce = () => (written ??= write(models));

  /** What an update may ask for. `undefined` when the request is not one of the expected ones. */
  const known: Record<string, (args: Args) => unknown> = {
    findOne({ collection: from, select, where }) {
      const id = required(where, "id");
      if (from !== collection || select || !wanted.has(String(id))) return undefined;
      const doc = documents.get(String(id));
      if (!doc) return null;
      const fit = fits(doc, where);
      return fit === undefined ? undefined : fit ? copy(doc) : null;
    },
    findVersions({ collection: from, limit, page, select, sort, where }) {
      const parent = String(required(where, "parent"));
      const list = dates.get(parent);
      if (from !== collection || !list || limit !== 1 || select || sort !== "-updatedAt") return undefined;
      if (page) {
        // "Is there one too many?" Only its date matters.
        if (Object.keys(where ?? {}).join() !== "parent") return undefined;
        const updatedAt = list[page - 1];
        return { docs: updatedAt ? [{ updatedAt }] : [] };
      }
      const version = latest.get(parent);
      if (!version) return list.length ? undefined : { docs: [] };
      const fit = fits(version, where);
      return fit === undefined ? undefined : { docs: fit ? [copy(version)] : [] };
    },
    updateOne({ collection: from, data, id, options, select, where }) {
      const doc = documents.get(String(id));
      if (from !== collection || !doc || !data || select || where || options || Object.keys(data).some((key) => key.startsWith("$"))) return undefined;
      // The database leaves a field alone when its value is `undefined`.
      const values = Object.fromEntries(Object.entries(copy(data)).filter(([key, value]) => key !== "id" && value !== undefined));
      const next = { ...doc, ...values, id: doc.id } as Doc;
      documents.set(doc.id, next);
      changed.set(doc.id, { ...changed.get(doc.id), ...values });
      return copy(next);
    },
    createVersion({ autosave, collectionSlug, createdAt, parent, publishedLocale, snapshot, updatedAt, versionData }) {
      const id = String(parent);
      const list = dates.get(id);
      if (collectionSlug !== collection || !list || autosave || publishedLocale || snapshot) return undefined;
      const version = { createdAt, parent: id, updatedAt, version: copy(versionData) } as (typeof added)[number];
      added.push(version);
      list.unshift(version.updatedAt);
      const next: Version = { latest: true, parent: id, updatedAt: version.updatedAt, version: version.version };
      latest.set(id, next);
      return copy(next);
    },
    deleteVersions({ collection: from, where }) {
      const { parent, updatedAt, ...more } = (where ?? {}) as Record<string, { equals?: string; less_than_equal?: string }>;
      const list = dates.get(String(parent?.equals));
      const until = updatedAt?.less_than_equal;
      if (from !== collection || !list || !until || Object.keys(more).length) return undefined;
      expired.push({ parent: String(parent.equals), updatedAt: until });
      dates.set(String(parent.equals), list.filter((date) => date > until));
      return null;
    },
    deleteMany({ collection: from, req: inside, where }) {
      const id = required(where, "document.value");
      if (from !== LOCKS || inside || !wanted.has(String(id)) || required(where, "document.relationTo") !== collection) return undefined;
      unlocked.push(String(id));
      return null;
    },
  };

  const grouped = new Proxy(db, {
    get(target, name) {
      const value = Reflect.get(target, name, target);
      if (typeof value !== "function" || typeof name !== "string") return value;
      // After an error Payload undoes everything. Nothing that was collected may still be written then.
      if (name === "rollbackTransaction") return value.bind(target);
      return async (args: Args) => {
        if (!written) {
          const answer = known[name]?.(args);
          if (answer !== undefined) return answer;
          report(req, `an update asked the database for "${name}" in a way that is not known`);
        }
        await writeOnce();
        return (value as (args: Args) => unknown).call(target, args);
      };
    },
  });

  const inGroup = Object.create(payload, { db: { value: grouped } }) as typeof payload;
  try {
    for (const id of ids) await update(inGroup, id);
    // Also when it was needed earlier: Payload may have caught its error, and then it is thrown again here.
    await writeOnce();
  } finally {
    // Payload's local API writes itself into the request.
    req.payload = payload;
  }
}

/** Makes files public, or private again: all of them, or none if anything fails. Each file is changed once, however often it is named. */
export async function setFileStatus(req: PayloadRequest, files: Pick<AssetReference, "collection" | "id">[], status: Status) {
  const ids = new Map<FileCollection, Set<string>>();
  for (const { collection, id } of files) ids.set(collection, (ids.get(collection) ?? new Set()).add(String(id)));
  try {
    for (const [collection, set] of ids) await setStatus(req, collection, [...set], status);
  } catch (err) {
    // Somebody has saved one of these files since they were read. Their work is kept, and nothing of this is.
    if (isWriteConflict(err)) throw new APIError("One of the files has just been changed by someone else. Please try again in a moment.", 409, null, true);
    throw err;
  }
}
