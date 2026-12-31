import type { CollectionBeforeValidateHook, FlattenedField } from "payload";

/*
 * Restoring a version exactly as it was.
 *
 * A version does not mention fields that were empty when it was saved. Payload
 * then leaves those fields out of the restored record as well, and the database
 * keeps what they have by now: a PDF that was added later would stay public.
 * So everything the version does not mention is emptied by name.
 */

type Data = Record<string, unknown>;

/** Set by hooks and by Payload, never by an editor. */
const MANAGED = new Set(["_status", "claim", "createdAt", "deletedAt", "firstPublishedAt", "formerSlugs", "id", "slug", "taken", "updatedAt"]);
const isData = (value: unknown): value is Data => typeof value === "object" && value !== null && !Array.isArray(value);

export function withEmptyFields(fields: FlattenedField[], version: Data): Data {
  const whole = { ...version };
  for (const field of fields) {
    if (MANAGED.has(field.name)) continue;
    const value = version[field.name];
    if (field.type === "array") {
      whole[field.name] = Array.isArray(value) ? value.map((row) => (isData(row) ? withEmptyFields(field.flattenedFields, row) : row)) : [];
    } else if (field.type !== "blocks" && "flattenedFields" in field) {
      whole[field.name] = withEmptyFields(field.flattenedFields, isData(value) ? value : {});
    } else {
      whole[field.name] = value ?? (field.type === "blocks" || ("hasMany" in field && field.hasMany) ? [] : null);
    }
  }
  return whole;
}

/** For a collection. Runs before its other hooks, so that they judge the version and not a mixture. */
export const restoreExactly: CollectionBeforeValidateHook = ({ collection, context, data, originalDoc }) => {
  if (!context.isRestoringVersion || !data) return data;
  return {
    ...withEmptyFields(collection.flattenedFields, data),
    // Payload decides this only after the hooks, which would take the draft for a publication.
    ...(context.isRestoringAsDraft === true && { _status: "draft" }),
    // An address that has been public stays, also if the version is older than that.
    ...(originalDoc?.firstPublishedAt && { slug: originalDoc.slug }),
  };
};
