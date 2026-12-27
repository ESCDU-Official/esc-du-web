/**
 * Which committee the homepage preview shows. It holds an ID and grants nothing:
 * the homepage reads it only in Draft Mode, after checking the sign-in again.
 */
export const HOMEPAGE_COMMITTEE_COOKIE = "escdu-homepage-committee";

/** The same for a publication: the ID of an issue, or "feed" for the published ones. */
export const HOMEPAGE_ISSUE_COOKIE = "escdu-homepage-issue";

/** The address behind the editor's Preview button. The route checks the sign-in itself. */
export const previewUrl = (type: string, id?: unknown) =>
  `/preview?${new URLSearchParams({ type, ...(id ? { id: String(id) } : {}) })}`;
