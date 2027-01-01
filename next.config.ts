import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import { FORM_LIMIT } from "./src/cms/form-limits";
import { isIndexed } from "./src/lib/site-url";

/*
 * For every answer, also of the admin and the API.
 *
 * There is no rule about which scripts may run. Next.js and Payload write small
 * scripts into their pages, so such a rule would have to allow all of those, and
 * then it protects nothing, or mark each one, and then no page could be kept
 * ready. What protects against foreign scripts here is that nothing typed into
 * the CMS is ever shown as HTML.
 */
const protection = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // No other website may show this one, or the admin, in a frame of its own.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  // Previews, tests, and production before SITE_URL is set. See lib/site-url.ts.
  ...(isIndexed ? [] : [{ key: "X-Robots-Tag", value: "noindex" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Needed for app/global-not-found.tsx: the site and the admin have separate root layouts.
    globalNotFound: true,
    // The forms of the admin. See cms/form-limits.ts.
    serverActions: { bodySizeLimit: FORM_LIMIT },
  },
  // Browsers ask each time whether a page has changed. By itself Next.js also lets them show their
  // old copy for up to a year while they ask, so a visitor who came back could be shown a page that
  // was withdrawn, or a registration that is over.
  // Not for files, the admin and previews, which have stricter rules of their own. Vercel does the
  // same by itself, and needs the unchanged answer of Next.js to keep pages ready.
  headers: async () => [
    { source: "/:path*", headers: protection },
    ...(process.env.VERCEL
      ? []
      : [
          {
            source: "/((?!api/|admin|_next/|(?:.*/)?preview(?:/|$)|.*\\.).*)",
            missing: [{ type: "cookie" as const, key: "__prerender_bypass" }],
            headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
          },
        ]),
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
