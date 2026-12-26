import { APIError, NotFound, type CollectionSlug, type Endpoint, type Where } from "payload";
import { isWriteConflict } from "./assets";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const onlyKey = (value: unknown, key: string) =>
  isRecord(value) && Object.keys(value).length === 1 ? value[key] : undefined;

/** The ID in `{ and: [{ id: { equals } }, { deletedAt: { exists: true } }] }`. Any other filter gives nothing. */
function oneTrashedId(where: unknown) {
  const conditions = onlyKey(where, "and");
  if (!Array.isArray(conditions) || conditions.length !== 2) return;
  const id = onlyKey(onlyKey(conditions[0], "id"), "equals");
  const trashed = onlyKey(onlyKey(conditions[1], "deletedAt"), "exists");
  if (typeof id === "string" && /^[a-f\d]{24}$/i.test(id) && String(trashed) === "true") return id;
}

/**
 * Replaces Payload's bulk delete endpoint. The "Permanently Delete" button of a
 * single trashed item calls that endpoint too, so `disableBulkDelete` blocks it.
 * Only that exact request is accepted here, and it runs as an ordinary delete of
 * one item: the same hooks, checks and transaction. Everything else is refused.
 */
export const deleteOneFromTrash = (slug: string): Endpoint => ({
  path: "/",
  method: "delete",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const id = oneTrashedId(req.query.where);
    if (!id) throw new APIError("Items can only be permanently deleted one at a time, from the trash.", 403, null, true);

    const collection = slug as CollectionSlug;
    const one = { collection, depth: 0, overrideAccess: false, req, trash: true } as const;
    const where: Where = { and: [{ id: { equals: id } }, { deletedAt: { exists: true } }] };
    const { totalDocs } = await req.payload.find({ ...one, limit: 1, where });
    if (totalDocs !== 1) throw new NotFound(req.t);

    const doc = await req.payload.delete({ ...one, id, overrideLock: false }).catch((err) => {
      if (!isWriteConflict(err)) throw err;
      throw new APIError("Another change to the same item is being saved. Please try again in a moment.", 409, null, true);
    });
    return Response.json({ docs: [doc], errors: [], message: req.t("general:deletedSuccessfully") });
  },
});
