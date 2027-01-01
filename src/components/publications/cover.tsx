import Image from "next/image";
import { publicationSeries, type SeriesTone } from "@/content/publications";
import { brand, type IssueCover } from "@/content/site";
import { languageOf } from "@/lib/committee";

/** The colour of each series, shared by its covers and its pages. */
export const tones: Record<SeriesTone, string> = {
  forest: "bg-[linear-gradient(155deg,#2a7a4f_0%,var(--color-forest)_35%,var(--color-night)_100%)]",
  charcoal: "bg-[linear-gradient(155deg,#3a423d_0%,var(--color-charcoal)_45%,#0b0d0c_100%)]",
};

/**
 * A volume standing on the shelf, always 3:4. Its printed cover is never
 * cropped: it keeps its own shape, and the spine in the colour of the series
 * takes what is left. Without one, a typographic cover is drawn from what is
 * known about the issue.
 */
export function Cover({ cover: { curve, date, number, photo, series, theme }, sizes }: { cover: IssueCover; sizes: string }) {
  const { name, short, tone } = publicationSeries[series];
  return (
    <div
      className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-r-xl rounded-l-sm text-ivory shadow-[0_40px_70px_-30px_rgb(10_31_21/0.7)] ${photo ? "" : "p-6 sm:p-7"} ${tones[tone]}`}
    >
      {/* spine */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3 bg-black/25" />
      <span aria-hidden="true" className="absolute inset-y-0 left-3 w-px bg-white/10" />
      {photo ? (
        <span className="absolute inset-y-0 right-0 left-3">
          <Image src={photo.src} alt={photo.alt} fill sizes={sizes} unoptimized={photo.unoptimized} className="object-contain object-right" draggable={false} />
        </span>
      ) : (
        <>
          {/* data pattern */}
          <svg aria-hidden="true" viewBox="0 0 300 400" className="absolute inset-0 h-full w-full opacity-[0.14]">
            {Array.from({ length: 14 }, (_, k) => (
              <line key={k} x1="0" y1={30 + k * 28} x2="300" y2={30 + k * 28} stroke="white" strokeWidth="0.5" />
            ))}
            <path
              d={`M-10 ${330 - curve * 14} C 80 ${300 - curve * 10}, 160 ${210 + curve * 8}, 310 ${110 + curve * 12}`}
              stroke="#d94b50"
              strokeWidth="3"
              fill="none"
            />
          </svg>

          <div className="relative flex items-start justify-between">
            <Image src={brand.mark.src} alt="" width={36} height={40} className="h-9 w-auto opacity-90" />
            <span className="text-[0.6rem] font-medium uppercase tracking-[0.25em] text-ivory/60">{number}</span>
          </div>
          <div className="relative">
            <span aria-hidden="true" className="mb-4 block h-0.5 w-10 bg-crimson" />
            <p className="font-serif text-[2.6rem] leading-none tracking-tight">{short}</p>
            {(theme || short !== name) && (
              <p lang={languageOf(theme)} className="mt-3 line-clamp-4 font-serif text-sm leading-snug italic [&:lang(bn)]:not-italic break-words text-ivory/75">
                {theme ?? name}
              </p>
            )}
            {date && <p className="mt-6 text-[0.6rem] uppercase tracking-[0.25em] text-ivory/75">{date}</p>}
          </div>
        </>
      )}
    </div>
  );
}

/** The cover by itself, in its own shape, for the pages of a volume and a series. */
export function PrintedCover({ cover, preload, sizes, small }: { cover: IssueCover; preload?: boolean; sizes: string; small?: boolean }) {
  const { photo, series } = cover;
  // The line keeps the edge visible on a background in the same colour.
  const edge = "rounded-r-xl rounded-l-sm ring-1 ring-ivory/15";
  if (!photo) return <div className={edge}>{small ? <SmallCover cover={cover} className="w-full" /> : <Cover cover={cover} sizes={sizes} />}</div>;
  return (
    <div className={`relative overflow-hidden pl-2.5 shadow-[0_40px_70px_-30px_rgb(10_31_21/0.7)] ${edge} ${tones[publicationSeries[series].tone]}`}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-2.5 bg-black/25" />
      <Image
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        sizes={sizes}
        preload={preload}
        unoptimized={photo.unoptimized}
        className="block h-auto w-full"
      />
    </div>
  );
}

/** A thumbnail for lists. The volume number stands beside it, so it is decoration. */
export function SmallCover({ className = "w-16 sm:w-20", cover: { curve, photo, series } }: { className?: string; cover: IssueCover }) {
  const { tone } = publicationSeries[series];
  return (
    <span aria-hidden="true" className={`relative block aspect-[3/4] shrink-0 overflow-hidden rounded-r-md rounded-l-[2px] shadow-[0_12px_20px_-12px_rgb(10_31_21/0.6)] ${className} ${tones[tone]}`}>
      <span className="absolute inset-y-0 left-0 w-1 bg-black/25" />
      {photo ? (
        <span className="absolute inset-y-0 right-0 left-1">
          <Image src={photo.src} alt="" fill sizes="5rem" unoptimized={photo.unoptimized} className="object-contain object-right" />
        </span>
      ) : (
        <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full opacity-60">
          <path d={`M-10 ${330 - curve * 14} C 80 ${300 - curve * 10}, 160 ${210 + curve * 8}, 310 ${110 + curve * 12}`} stroke="#d94b50" strokeWidth="6" fill="none" />
        </svg>
      )}
    </span>
  );
}
