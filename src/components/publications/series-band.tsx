import Link from "next/link";
import { publicationSeries, type SeriesKey, type SeriesTone } from "@/content/publications";

/** A calmer version of the cover colours, dark enough for text anywhere on it. */
const bands: Record<SeriesTone, string> = {
  forest: "bg-[linear-gradient(160deg,var(--color-forest)_0%,var(--color-forest-deep)_50%,var(--color-night)_100%)]",
  charcoal: "bg-[linear-gradient(160deg,#2b322e_0%,var(--color-charcoal)_50%,#0b0d0c_100%)]",
};
const kinds: Record<SeriesTone, string> = { forest: "text-mint", charcoal: "text-ivory/75" };

/** A full-width part of a page in the colour of its series. */
export function SeriesBand({
  children,
  className = "",
  labelledBy,
  series,
}: {
  children: React.ReactNode;
  className?: string;
  labelledBy: string;
  series: SeriesKey;
}) {
  return (
    <section aria-labelledby={labelledBy} className={`relative overflow-hidden text-ivory [&_:focus-visible]:outline-mint ${bands[publicationSeries[series].tone]} ${className}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}

/** "Magazine" or "Research Journal", so that the two are never mistaken for each other. */
export function SeriesKind({ href, label, series }: { href?: string; label?: string; series: SeriesKey }) {
  const { kind, tone } = publicationSeries[series];
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tracking-[0.22em] uppercase ${kinds[tone]}`}>
      <span className="h-px w-8 bg-current opacity-50" aria-hidden="true" />
      {href && label && (
        <>
          <Link href={href} className="transition-colors duration-300 hover:text-ivory">
            {label}
          </Link>
          <span aria-hidden="true">·</span>
        </>
      )}
      <span>{kind}</span>
    </p>
  );
}
