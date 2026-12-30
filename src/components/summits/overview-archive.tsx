import Image from "next/image";
import Link from "next/link";
import { momentsOf, phaseLabels } from "@/content/summits";
import { SUMMIT_ARCHIVE } from "@/content/site";
import type { SummitEntry } from "@/lib/cms/queries";
import type { plot } from "./curve";
import { Standing } from "./overview-featured";
import { Years } from "./overview-years";
import { announcedDates, plural, Words } from "./parts";

export type ArchiveEdition = SummitEntry & { point: ReturnType<typeof plot>[number]; year: number };

/** A list longer than this has the years as a way to jump. */
const LONG = 8;
const idOf = (year: number) => `edition-${year}`;

/**
 * All editions, the latest first, along the curve of the opening turned by a
 * quarter: whoever reads on goes back in time. The space after an edition grows
 * with the years up to the one before it, and nothing is said about them,
 * because an edition may only be missing in the CMS.
 */
export function Archive({ builtAt, editions, elsewhere }: { builtAt: number; editions: ArchiveEdition[]; elsewhere: Set<string> }) {
  // The same heights as in the opening, with the latest at the far end.
  const highest = 100 - editions[0].point.y || 1;
  const across = editions.map(({ point }) => Math.round(((100 - point.y) / highest) * 1000) / 10);
  // As in the opening, the line is dashed after the last Summit that was held.
  const held = editions.findIndex(({ phase }) => phase === "past" || phase === "ongoing");
  return (
    <section id={SUMMIT_ARCHIVE} data-ground="paper" aria-labelledby="editions-title" className="summit-part bg-[#fbfaf6] py-20 sm:py-28">
      <div className="container-x">
        <header className="summit-part-head">
          <h2 id="editions-title" className="font-serif text-[clamp(min(2.5rem,12.5vw),6vw,5rem)] leading-none font-light tracking-[-0.03em]">
            {editions.length > 1 ? "Every edition" : "The edition"}
          </h2>
          {editions.length > 1 && (
            <p className="text-sm text-charcoal/75">
              {plural(editions.length, "edition")}, {editions.at(-1)!.year}–{editions[0].year}
            </p>
          )}
        </header>
      </div>
      {editions.length > LONG && <Years editions={editions.map(({ year }) => ({ id: idOf(year), year }))} />}
      <div className="container-x">
        <ol>
          {editions.map(({ dateLabel, dates, href, id, phase, picture, theme, title, venues, year }, i) => {
            const next = editions[i + 1];
            const from = across[i];
            const to = across[i + 1];
            const gap = next ? Math.min(year - next.year - 1, 3) : 0;
            const image = elsewhere.has(id) ? undefined : picture;
            const when = announcedDates(dateLabel, phase);
            const settled = phase === "cancelled" || phase === "postponed" || momentsOf(dates).every((moment) => moment <= builtAt);
            return (
              <li key={id} id={idOf(year)} className="ov-edition group" data-phase={phase} style={{ "--from": `${from}%`, "--gap": gap } as React.CSSProperties}>
                <span aria-hidden="true" className="ov-track">
                  {next && (
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                      <path d={`M${from} 0 C${from} 50, ${to} 50, ${to} 100`} className="ov-faint" />
                      <path d={`M${from} 0 C${from} 50, ${to} 50, ${to} 100`} className="ov-drawn" data-ahead={held < 0 || i < held || undefined} />
                    </svg>
                  )}
                  <span className="ov-line" />
                  <span className="ov-dot" data-phase={phase} />
                </span>
                <p aria-hidden="true" className="ov-numeral">
                  {year}
                </p>
                <div className="ov-what">
                  <h3 className="font-medium">
                    <Link href={href!} prefetch={false} className="ov-go">
                      <span className="summit-underline">{title}</span>
                      <span className="sr-only">, {year}</span>
                    </Link>
                  </h3>
                  {theme && <Words as="p" serif text={theme} className="mt-2 max-w-2xl font-serif text-[clamp(1.35rem,2vw,1.875rem)] leading-[1.25] font-light tracking-[-0.01em] text-balance break-words" />}
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-charcoal/75">
                    {when && <Words text={when} />}
                    {venues[0] && <Words text={venues[0].name} className="break-words" />}
                    <span className={phase === "past" ? undefined : "font-medium text-charcoal"}>{settled ? phaseLabels[phase] : <Standing builtAt={builtAt} dates={dates} />}</span>
                  </p>
                </div>
                {image && (
                  <span className="ov-shot" data-tall={image.height > image.width || undefined}>
                    <Image src={image.src} alt="" width={image.width} height={image.height} unoptimized={image.unoptimized} sizes="(min-width: 1024px) 15rem, 7rem" />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
