/**
 * Until Cloudinary is connected, files are kept in /media-uploads on this
 * computer. A deployed server loses such files, so uploads are off there.
 * To connect permanent storage: add its adapter in payload.config.ts, set
 * STORAGE to its name and let uploads through.
 */
export const STORAGE = "local";
export const uploadsAllowed = () => process.env.NODE_ENV !== "production" && !process.env.VERCEL;
