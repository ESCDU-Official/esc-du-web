import Image from "next/image";
import { CurveGlyph } from "@/components/ui/curve-glyph";
import type { Photo } from "@/content/site";

/**
 * Fills its frame with a member's portrait, or with the axes and curve of the logo when there is none.
 * In the `archive` it is grey until pointed at. Without a mouse it is always in colour.
 */
export function Portrait({
  archive,
  image,
  sizes,
}: {
  archive?: boolean;
  image?: Photo;
  /** The `sizes` of a photograph that is `k` times as wide as the frame. */
  sizes: (k: number) => string;
}) {
  if (!image) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(160deg,#eef0ea,#dfe4dc)] text-forest/30">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_12px,rgb(25_30_27/0.035)_12px_13px)]" />
        <CurveGlyph className="relative size-[min(4rem,34%)] opacity-60" />
      </div>
    );
  }
  return (
    <Image
      src={image.src}
      alt={image.alt}
      unoptimized={image.unoptimized}
      fill
      sizes={sizes(image.spread ?? 1)}
      style={{ objectPosition: image.position }}
      className={`object-cover ${archive ? "motion-safe:transition-[filter] motion-safe:duration-700 mouse:grayscale mouse:group-focus-within/card:grayscale-0 mouse:group-hover/card:grayscale-0" : ""}`}
    />
  );
}
