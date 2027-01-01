import type { Adapter } from "@payloadcms/plugin-cloud-storage/types";
import { getStorageFilePath, resolveSignedURLKey } from "@payloadcms/plugin-cloud-storage/utilities";
import { v2 as cloudinary, type ImageFormat, type TransformationOptions, type UploadApiOptions } from "cloudinary";
import fs from "fs";
import { APIError, type PayloadHandler } from "payload";
import { assertClientUploadAccess, assertClientUploadAllowed, assertClientUploadFileSize } from "payload/internal";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import { keepOriginalName, safeFileName } from "./file-name";
import { cloudinaryEnv, isUploadSlug, mimeTypesOf, tooLarge, uploadRules } from "./uploads";

/*
 * Images in Cloudinary. Every image is stored as "authenticated": it opens
 * only through an address that this server has signed.
 *
 * Such an address never expires on the free plan and cannot be withdrawn, so
 * none is ever given to a browser. Images are served from /api/media/file/…,
 * where Payload checks access on every request, and this server fetches them.
 */

const account = {
  cloud_name: cloudinaryEnv.cloudName,
  api_key: cloudinaryEnv.apiKey,
  api_secret: cloudinaryEnv.apiSecret,
};

/** Refuses anything but photographs, whatever the browser claims. */
const FORMATS: ImageFormat[] = ["jpg", "png", "webp", "avif"];

/** Large photographs are reduced before they travel through our server. */
const WEB_SIZE: TransformationOptions = { width: 2560, height: 2560, crop: "limit", quality: "auto:best" };
/** For the grids of the Gallery, whose photographs are never shown wider than this. Saves most of the traffic between Cloudinary and this server. */
const GRID: TransformationOptions = { width: 1600, height: 1600, crop: "limit", quality: "auto:good" };
const THUMBNAIL: TransformationOptions = { width: 480, height: 480, crop: "limit", quality: "auto" };

/** A small copy for the admin lists. */
export const thumbnailAddress = (filename: unknown) => `/api/media/file/${encodeURIComponent(String(filename))}?size=thumbnail`;

/** `path` is "<object key>/<file name>", the same in the database and in Cloudinary. */
const split = (path: string) => {
  const dot = path.lastIndexOf(".");
  return { public_id: `${cloudinaryEnv.folder}/${path.slice(0, dot)}`, format: path.slice(dot + 1) };
};

/** For this server only. See above. */
function signedImageUrl(path: string, transformation?: TransformationOptions) {
  const { format, public_id } = split(path);
  return cloudinary.url(public_id, {
    ...account,
    type: "authenticated",
    format,
    secure: true,
    sign_url: true,
    analytics: false,
    force_version: false,
    ...(transformation && { transformation }),
  });
}

/** The untouched original, for backups. For this server only. */
export const originalImage = (path: string) => signedImageUrl(path);

const uploadOptions = (path: string) =>
  ({
    public_id: split(path).public_id,
    asset_folder: cloudinaryEnv.folder,
    allowed_formats: FORMATS,
    overwrite: false,
    type: "authenticated",
  }) satisfies UploadApiOptions;

export const cloudinaryAdapter: Adapter = ({ collection }) => ({
  name: "cloudinary",
  clientUploads: true,
  requiresClientUploadReceipt: true,
  // Only for files sent through our server, such as import scripts. The admin uploads directly.
  handleUpload: async ({ file, storageFilePath }) => {
    await new Promise<void>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ ...account, ...uploadOptions(storageFilePath) }, (error, result) =>
        error || !result ? reject(new APIError(`Cloudinary: ${error?.message ?? "upload failed"}`, 502)) : resolve(),
      );
      pipeline(file.tempFilePath ? fs.createReadStream(file.tempFilePath) : Readable.from([file.buffer]), stream).catch(reject);
    });
  },
  handleDelete: async ({ storageFilePath }) => {
    const { public_id } = split(storageFilePath);
    const { result } = await cloudinary.uploader.destroy(public_id, { ...account, type: "authenticated", invalidate: true });
    if (result !== "ok" && result !== "not found") throw new Error(`Cloudinary could not delete the image: ${result}`);
  },
  // Payload has checked access before it calls this. Older local files are left to Payload itself.
  staticHandler: async (req, { doc, params }) => {
    const path = await getStorageFilePath({ ...params, collection, doc, req });
    if (!path.includes("/")) return undefined as unknown as Response;
    // A new upload is checked against the untouched original.
    const copies: Record<string, TransformationOptions> = { grid: GRID, thumbnail: THUMBNAIL };
    const size = params.clientUploadContext ? undefined : (copies[req.searchParams?.get("size") ?? ""] ?? WEB_SIZE);
    const image = await fetch(signedImageUrl(path, size), { cache: "no-store", signal: req.signal });
    if (!image.ok || !image.body) {
      if (image.status !== 404) req.payload.logger.error(`Cloudinary answered ${image.status} for ${params.filename}.`);
      return new Response(null, { status: image.status === 404 ? 404 : 502 });
    }
    return new Response(image.body, {
      headers: {
        "Cache-Control": "private, max-age=300",
        "Content-Type": image.headers.get("Content-Type") ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
});

/** Puts an image from a backup back under its old name. It never replaces one that is there. */
export async function restoreImage(path: string, file: string) {
  const stored = await cloudinary.uploader.upload(file, { ...account, ...uploadOptions(path) });
  return (stored as { existing?: boolean }).existing ? "kept" : "restored";
}

/** Signs one direct upload from the browser: one file name, one folder, valid for an hour. */
export const signImageUpload: PayloadHandler = async (req) => {
  const { collectionSlug, filename, filesize, mimeType } = (await req.json?.()) ?? {};
  await assertClientUploadAccess({ collectionSlug, req });
  if (!isUploadSlug(collectionSlug) || uploadRules[collectionSlug].storage !== "cloudinary") {
    throw new APIError("Images cannot be uploaded here.", 400, null, true);
  }
  const collection = req.payload.collections[collectionSlug].config;
  assertClientUploadAllowed({ collection, filename, mimeType });
  assertClientUploadFileSize(filesize);
  if (!mimeTypesOf(collection).includes(mimeType)) {
    throw new APIError("Please choose a JPEG, PNG, WebP or AVIF image.", 400, null, true);
  }
  if (filesize > uploadRules[collectionSlug].limit) throw new APIError(tooLarge(collectionSlug), 400, null, true);

  const key = await resolveSignedURLKey({ collectionSlug, filename: safeFileName(collectionSlug, filename), req });
  const clientUploadContext = keepOriginalName(req, collectionSlug, key.clientUploadContext, filename);
  const fields = {
    ...uploadOptions(key.fileKey),
    allowed_formats: FORMATS.join(","),
    overwrite: "false",
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  return Response.json({
    clientUploadContext,
    fields: { ...fields, api_key: account.api_key, signature: cloudinary.utils.api_sign_request(fields, account.api_secret) },
    filename: key.sanitizedFilename,
    url: `https://api.cloudinary.com/v1_1/${account.cloud_name}/image/upload`,
  });
};
