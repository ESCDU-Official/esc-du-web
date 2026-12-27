import type { Metadata } from "next";
import type { SiteImage } from "./queries";

/** Social-media image tags, or nothing when there is no image. */
export function shareImages(image: Pick<SiteImage, "alt" | "height" | "src" | "width"> | undefined): Pick<Metadata, "openGraph" | "twitter"> {
  if (!image) return {};
  const { alt, height, src: url, width } = image;
  return { openGraph: { images: [{ url, width, height, alt }] }, twitter: { card: "summary_large_image", images: [url] } };
}
