/*
 * The one place that knows the public address of the website.
 *
 * Set SITE_URL, for example https://www.example.org, in the settings of the
 * production deployment. Nothing in the code has to change for another domain.
 *
 * Without it, a production deployment on Vercel uses its own vercel.app
 * address, and every other server has no address: then canonical links, sharing
 * images and the sitemap are left out instead of naming a wrong one.
 *
 * Read by next.config.ts too, so it imports nothing.
 */

const { NODE_ENV, SITE_URL, VERCEL_BRANCH_URL, VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL } = process.env;

/** "https://www.example.org" from what somebody typed, or an explanation. A wrong address would be in every page, so the build stops. */
export function readSiteUrl(value: string | undefined) {
  const typed = value?.trim();
  if (!typed) return undefined;
  const url = URL.canParse(typed) ? new URL(typed) : undefined;
  const local = !url?.hostname.includes(".") || /^[\d.]+$|\.(local|localhost|internal)$/.test(url.hostname);
  if (!url || url.protocol !== "https:" || local || url.pathname !== "/" || url.search || url.hash || url.username || url.port) {
    throw new Error("SITE_URL must be the public address alone, such as https://www.example.org");
  }
  return url.origin;
}

const chosen = readSiteUrl(SITE_URL);
const onVercel = (host: string | undefined) => (host ? `https://${host}` : undefined);
const production = VERCEL_ENV ? VERCEL_ENV === "production" : NODE_ENV === "production";

/** Without a slash at the end. Nothing when it is not known. */
export const siteUrl = chosen ?? (VERCEL_ENV === "production" ? onVercel(VERCEL_PROJECT_PRODUCTION_URL) : undefined);

/** "https://www.example.org/blog", or nothing when the address is not known. */
export const absolute = (path: string | undefined) => (siteUrl && path ? new URL(path, siteUrl).href : undefined);

/**
 * Search engines may list the website only in production and only once SITE_URL
 * is set. Previews, tests and the time before the launch stay out of them.
 */
export const isIndexed = production && Boolean(chosen);

/** From where the admin may be used: this website's own addresses. Empty when none is known, as in development. */
export const ownOrigins = siteUrl ? [...new Set([siteUrl, onVercel(VERCEL_PROJECT_PRODUCTION_URL), onVercel(VERCEL_BRANCH_URL), onVercel(VERCEL_URL)])].filter((origin) => origin !== undefined) : [];
