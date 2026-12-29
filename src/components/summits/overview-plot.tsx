"use client";

import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { SUMMIT_ARCHIVE } from "@/content/site";
import { featuredMoments, featuredOf, isStopped, phaseLabels, phaseOf, type SummitDates } from "@/content/summits";
import { useNow } from "@/lib/use-now";
import { curveAround } from "./curve";

export type PlotEdition = {
  dates: SummitDates;
  href: string;
  /** What is said about it while it is pointed at. */
  said: React.ReactNode;
  x: number;
  y: number;
  year: number;
};

/** Years closer than this, in percent of the width, do not fit side by side in full size. */
const CLOSE = 4.8;

/**
 * The Summits as a graph: every edition a point in time on the curve of the
 * ESCDU mark. The line is drawn through as far as Summits have been held. From
 * there it is dashed, as economists draw what is still to come.
 *
 * On a wide screen every point leads to its edition, and says which one it is.
 * On a narrow one it is a picture, with a way to the archive below, which has the links.
 */
export function Plot({ builtAt, editions }: { builtAt: number; editions: PlotEdition[] }) {
  const now = useNow(featuredMoments(editions), builtAt);
  const phases = editions.map(({ dates }) => phaseOf(dates, now));
  const held = phases.findLastIndex((phase) => phase === "past" || phase === "ongoing");
  const { after, before } = curveAround(editions[held]?.x ?? 0);
  const { latest, lead } = featuredOf(editions, now);
  const first = lead ?? latest ?? editions.at(-1);
  return (
    <div className="ov-plot" data-close={editions.some(({ x }, i) => i > 0 && x - editions[i - 1].x < CLOSE) || undefined}>
      <div className="ov-field">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="ov-curve">
          <path d={after} className="ov-ahead" />
          <path d={before} />
        </svg>
        {editions.map(({ x, y, year }, i) => (
          <span key={year} aria-hidden="true" className="ov-point" data-phase={phases[i]} style={{ left: `${x}%`, top: `${y}%`, "--at": x } as React.CSSProperties} />
        ))}
        {editions.map(({ x, year }, i) =>
          i && i < editions.length - 1 ? null : (
            <span key={year} aria-hidden="true" className="ov-end" style={{ left: `${x}%` }}>
              {year}
            </span>
          ),
        )}
      </div>
      {editions.length > 1 && (
        <a href={`#${SUMMIT_ARCHIVE}`} className="ov-all">
          All editions
          <ArrowDown className="size-4" aria-hidden="true" />
        </a>
      )}
      <nav aria-label="Editions on the graph" className="ov-years">
        <ul>
          {editions.map(({ href, said, x, y, year }, i) => (
            <li key={year}>
              <Link href={href} prefetch={false} className="ov-year" data-first={editions[i] === first || undefined} style={{ "--x": `${x}%`, "--y": y / 100 } as React.CSSProperties}>
                <span className="ov-label">{year}</span>
                <span className="ov-said">
                  {said}
                  {phases[i] !== "past" && <span className={isStopped(phases[i]) ? "text-charcoal/75" : "font-medium text-forest"}> {phaseLabels[phases[i]]}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
