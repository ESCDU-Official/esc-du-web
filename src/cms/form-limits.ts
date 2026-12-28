import type { AfterErrorHook } from "payload";

/**
 * How large a form in the admin can be. Two different requests, two limits:
 *
 * - Saving sends the content of the entry to Payload's API, which takes up to
 *   1 MB of text. This is Payload's own limit for a form field and is kept.
 * - While someone types, and again after saving, the editor sends the whole form
 *   to the server to check it. That holds every value two to five times, so it
 *   is larger than the entry. Next.js allows 1 MB there, which long Bangla texts
 *   exceed: the entry was saved, but the editor did not get its answer.
 *
 * `next.config.ts` sets the second limit from here. Next.js has one such setting
 * for the whole website, so it also decides how much it reads of a form that a
 * visitor posts to any page, before it refuses it. Nothing else changes: not the
 * API, and not photographs and PDFs, which have limits of their own (cms/uploads.ts).
 */
export const FORM_LIMIT = 4 * 1024 * 1024;

const TOO_LARGE = "Multipart limit has been reached";

/** Says in words that an entry is too large. Payload refuses it before it reads it, so nothing has been saved. No colon: Payload makes a list of what follows one. */
export const explainTooLarge: AfterErrorHook = ({ error }) =>
  error.message === TOO_LARGE
    ? {
        response: { errors: [{ message: "This entry was not saved because it is too large. All of its text together can take up to 1 MB. Shorten it or move a part of it to another entry." }] },
        status: 413,
      }
    : undefined;
