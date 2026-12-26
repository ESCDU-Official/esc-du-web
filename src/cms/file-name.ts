import path from "path";
import type { PayloadRequest } from "payload";
import { createClientUploadReceipt, verifyClientUploadReceipt } from "payload/internal";
import { toSlug } from "./slug-text";
import { uploadRules, type UploadSlug } from "./uploads";

/**
 * Supabase refuses names with Bangla or accented letters, so stored names are
 * reduced to a–z. The random ending keeps every file, and its address, unique
 * for good. The original name is kept beside it, see below.
 */
export function safeFileName(slug: UploadSlug, original: string) {
  const { ext, name } = path.parse(original);
  return `${toSlug(name) || uploadRules[slug].fallbackName}-${crypto.randomUUID().slice(0, 8)}${ext.toLowerCase()}`;
}

/** The name as the editor knew it, without folders or invisible characters. */
export const displayName = (original: string) =>
  path.posix
    .basename(original.replaceAll("\\", "/"))
    .normalize("NFC")
    .replace(/\p{Cc}/gu, "")
    .trim()
    .slice(0, 200);

type Receipt = { signedReceipt: string };

/** Adds the original name to the signed receipt that comes back when the upload is saved. */
export function keepOriginalName<T extends Receipt>(req: PayloadRequest, collectionSlug: UploadSlug, upload: T, original: string): T {
  const { context, filename } = verifyClientUploadReceipt({ collectionSlug, req, signedReceipt: upload.signedReceipt });
  const named = { ...context, originalName: displayName(original) };
  return { ...upload, signedReceipt: createClientUploadReceipt({ collectionSlug, context: named, filename, req }) };
}
