import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import { FORM_LIMIT } from "./src/cms/form-limits";

const nextConfig: NextConfig = {
  experimental: {
    // Needed for app/global-not-found.tsx: the site and the admin have separate root layouts.
    globalNotFound: true,
    // The forms of the admin. See cms/form-limits.ts.
    serverActions: { bodySizeLimit: FORM_LIMIT },
  },
  // Browsers ask each time whether a page has changed. By itself Next.js also lets them show their
  // old copy for up to a year while they ask, so a visitor who came back could be shown a page that
  // was withdrawn, or a registration that is over.
  // Not for files, the admin and previews, which have stricter rules of their own.
  headers: async () => [
    {
      source: "/((?!api/|admin|_next/|(?:.*/)?preview(?:/|$)|.*\\.).*)",
      missing: [{ type: "cookie", key: "__prerender_bypass" }],
      headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
    },
  ],
  images: {
    // Resized images are kept for a day, which saves image bandwidth. The address of a
    // published file never changes, so only a file taken offline can be seen for longer.
    minimumCacheTTL: 60 * 60 * 24,
    // Files of this website, as Next.js allows by default, plus the smaller copies that the Gallery asks for.
    localPatterns: [
      { pathname: "/**", search: "" },
      { pathname: "/api/media/file/**", search: "?size=grid" },
    ],
    // Temporary placeholder photography is served from Unsplash.
    // Remove this once official ESCDU photographs live in /public.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withPayload(nextConfig);
