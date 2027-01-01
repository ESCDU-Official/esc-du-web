import { readSiteUrl } from "../lib/site-url";

const SERVICES = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CLOUDINARY_FOLDER",
  "DOCUMENTS_S3_ENDPOINT",
  "DOCUMENTS_S3_REGION",
  "DOCUMENTS_S3_BUCKET",
  "DOCUMENTS_S3_ACCESS_KEY_ID",
  "DOCUMENTS_S3_SECRET_ACCESS_KEY",
];

/** What a production server still needs, in words. Only names are ever given, never a value. Empty outside production. */
export function missingSettings(env: Record<string, string | undefined> = process.env): string[] {
  const production = env.VERCEL_ENV ? env.VERCEL_ENV === "production" : env.NODE_ENV === "production";
  if (!production) return [];
  const value = (name: string) => env[name]?.trim() ?? "";
  const notes: string[] = [];
  if (!/^mongodb(\+srv)?:\/\//.test(value("DATABASE_URI"))) notes.push("DATABASE_URI is missing or is not a MongoDB address");
  else if (!/^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(value("DATABASE_URI"))) notes.push("DATABASE_URI names no database before the question mark");
  if (value("PAYLOAD_SECRET").length < 32 || /^replace-with/.test(value("PAYLOAD_SECRET"))) notes.push("PAYLOAD_SECRET is missing or shorter than 32 characters");
  const absent = SERVICES.filter((name) => !value(name));
  if (absent.length) notes.push(`uploads and stored files are off, because these are missing: ${absent.join(", ")}`);
  for (const name of Object.keys(env)) if (/^NEXT_PUBLIC_.*(SECRET|KEY|URI|PASSWORD|TOKEN)/.test(name)) notes.push(`${name} would be sent to every visitor: remove it`);
  try {
    if (!readSiteUrl(env.SITE_URL)) notes.push("SITE_URL is not set, so search engines are told not to list the website");
  } catch (error) {
    notes.push((error as Error).message);
  }
  return notes;
}
