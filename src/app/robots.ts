import type { MetadataRoute } from "next";
import { absolute, isIndexed } from "@/lib/site-url";

/**
 * Advice for search engines, not protection: the admin, the API and previews
 * check the sign-in themselves. Where the website must not be listed, every
 * answer says "noindex" (next.config.ts). That only works if it may be read, so
 * reading is not forbidden there.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // Images and PDFs of published pages are served from the API.
      allow: ["/", "/api/media/file/", "/api/documents/file/"],
      disallow: ["/admin", "/api/", "/preview"],
    },
    sitemap: isIndexed ? absolute("/sitemap.xml") : undefined,
  };
}
