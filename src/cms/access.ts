import type { Access, FieldAccess } from "payload";

/** There is one account and there are no roles, so signed in means Super Admin. */
export const signedIn: Access = ({ req }) => Boolean(req.user);

/** For private fields such as internal notes. */
export const signedInField: FieldAccess = ({ req }) => Boolean(req.user);

/** For fields only our own hooks may set. */
export const nobody: FieldAccess = () => false;

/**
 * The Super Admin reads everything. Everyone else:
 * - over the REST API: nothing, not even published content;
 * - image files: only those of published images;
 * - from the website's own server code (the Local API): published content only.
 *   That code lives in lib/cms and always asks for these rules to be applied.
 */
export const publicReadsPublished: Access = ({ isReadingStaticFile, req }) => {
  if (req.user) return true;
  if (!isReadingStaticFile && req.payloadAPI !== "local") return false;
  return { _status: { equals: "published" } };
};
