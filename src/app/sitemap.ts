import type { MetadataRoute } from "next";
import { getSitemap } from "@/lib/cms/sitemap";
import { isIndexed } from "@/lib/site-url";

// Renewed with the rest of the website when something is published, and once a day.
export const revalidate = 86400;

/** Empty where search engines are not wanted: in previews, in tests, and before SITE_URL is set. */
const sitemap = async (): Promise<MetadataRoute.Sitemap> => (isIndexed ? getSitemap() : []);
export default sitemap;
