import Image from "next/image";
import { CurveGlyph } from "@/components/ui/curve-glyph";
import type { Photo } from "@/content/site";

/** Fills its frame with the event's image, or with the axes and curve of the logo when there is none. */
export function EventImage({ image, sizes, className = "" }: { image?: Photo; sizes: string; className?: string }) {
  if (!image) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(160deg,var(--color-forest),var(--color-forest-deep))] text-ivory/35">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_12px,rgb(247_245_239/0.035)_12px_13px)]" />
        <CurveGlyph className="relative size-[min(5rem,45%)]" />
      </div>
    );
  }
  return (
    <Image src={image.src} alt={image.alt} unoptimized={image.unoptimized} fill sizes={sizes} className={`object-cover ${className}`} />
  );
}
