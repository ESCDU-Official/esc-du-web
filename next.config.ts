import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Needed for app/global-not-found.tsx: the site and the admin have separate root layouts.
  experimental: { globalNotFound: true },
  images: {
    // Resized images are kept for a day, which saves image bandwidth. The address of a
    // published file never changes, so only a file taken offline can be seen for longer.
    minimumCacheTTL: 60 * 60 * 24,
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
