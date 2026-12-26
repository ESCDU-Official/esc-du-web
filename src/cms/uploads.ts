import type { CollectionConfig } from "payload";

const env = (name: string) => process.env[name]?.trim() ?? "";

export const cloudinaryEnv = {
  cloudName: env("CLOUDINARY_CLOUD_NAME"),
  apiKey: env("CLOUDINARY_API_KEY"),
  apiSecret: env("CLOUDINARY_API_SECRET"),
  folder: env("CLOUDINARY_FOLDER"),
};

export const documentsEnv = {
  endpoint: env("DOCUMENTS_S3_ENDPOINT"),
  region: env("DOCUMENTS_S3_REGION"),
  bucket: env("DOCUMENTS_S3_BUCKET"),
  accessKeyId: env("DOCUMENTS_S3_ACCESS_KEY_ID"),
  secretAccessKey: env("DOCUMENTS_S3_SECRET_ACCESS_KEY"),
};

/** Permanent storage is on when every value is present; the two services are always used together. */
const settings = [...Object.values(cloudinaryEnv), ...Object.values(documentsEnv)];
export const cloudStorage = settings.every(Boolean);
/** Some values are there and others are not, which is always a mistake. */
export const cloudStorageIncomplete = !cloudStorage && settings.some(Boolean);

/**
 * Without permanent storage, images are kept on this computer. A deployed
 * server loses such files, so uploads are off there. PDFs always need storage.
 */
export const uploadsAllowed = (slug: UploadSlug) =>
  cloudStorage || (slug === "media" && process.env.NODE_ENV !== "production" && !process.env.VERCEL);

const MB = 1024 * 1024;

/** What each upload collection accepts. `limit` is in bytes. */
export const uploadRules = {
  media: { limit: 10 * MB, fallbackName: "image", noun: "image", storage: "cloudinary" },
  documents: { limit: 50 * MB, fallbackName: "document", noun: "PDF", storage: "supabase" },
} as const;

export type UploadSlug = keyof typeof uploadRules;
export const LARGEST_UPLOAD = Math.max(...Object.values(uploadRules).map((rule) => rule.limit));
export const isUploadSlug = (slug: unknown): slug is UploadSlug => typeof slug === "string" && Object.hasOwn(uploadRules, slug);
export const tooLarge = (slug: UploadSlug) =>
  `This ${uploadRules[slug].noun} is too large. The limit is ${uploadRules[slug].limit / MB} MB.`;
export const mimeTypesOf = (collection: Pick<CollectionConfig, "upload"> | undefined) =>
  (typeof collection?.upload === "object" && collection.upload.mimeTypes) || [];
