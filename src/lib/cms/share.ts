import type { Metadata } from "next";
import { site } from "@/content/site";
import { absolute } from "@/lib/site-url";
import { getSiteSettings, type SiteImage } from "./queries";

type Shared = Pick<SiteImage, "alt" | "height" | "src" | "width">;

/**
 * The address of a page, for search engines and social media, and its sharing
 * image. A page without an image of its own gets the one in Site Settings.
 * Addresses are left out while the website has none of its own (lib/site-url.ts).
 */
export async function pageTags(path: string | undefined, own?: Shared): Promise<Pick<Metadata, "alternates" | "openGraph" | "twitter">> {
  const image = own ?? (await getSiteSettings()).shareImage;
  const url = absolute(path);
  // The file itself, without the mark for resized copies (cms/photo-copies.ts).
  const src = absolute(image?.src.split("?")[0]);
  return {
    ...(url && { alternates: { canonical: url } }),
    openGraph: {
      type: "website",
      siteName: `${site.name}, ${site.university}`,
      ...(url && { url }),
      ...(image && src && { images: [{ url: src, width: image.width, height: image.height, alt: image.alt }] }),
    },
    twitter: image && src ? { card: "summary_large_image", images: [src] } : { card: "summary" },
  };
}
