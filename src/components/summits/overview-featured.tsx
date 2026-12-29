"use client";

import { featuredMoments, featuredOf, isStopped, momentsOf, phaseLabels, phaseOf, type SummitDates } from "@/content/summits";
import { useNow } from "@/lib/use-now";

type Clock = { builtAt: number; dates: SummitDates };

/** Where a Summit stands, in words. */
export function Standing({ builtAt, dates }: Clock) {
  return phaseLabels[phaseOf(dates, useNow(momentsOf(dates), builtAt))];
}

/** Only while the Summit is happening. */
export function WhileOngoing({ builtAt, children, dates }: Clock & { children: React.ReactNode }) {
  return phaseOf(dates, useNow(momentsOf(dates), builtAt)) === "ongoing" ? children : null;
}

/** What leads the page, by the identifier of the edition. Only for those that can still come to lead it. */
export type Shown = {
  /** One of the others to come, in a line. */
  also: Record<string, React.ReactNode>;
  /** The last Summit that took place, below another one that leads. */
  latest: Record<string, React.ReactNode>;
  lead: Record<string, React.ReactNode>;
};

/**
 * Follows the clock while the page is open: when a Summit ends, it becomes the
 * latest one, and the next one takes its place. Everything it can show was made
 * on the server. The rules are those of content/summits.ts.
 */
export function Featured({ builtAt, editions, shown }: { builtAt: number; editions: { dates: SummitDates; id: string }[]; shown: Shown }) {
  const { also, latest, lead } = featuredOf(editions, useNow(featuredMoments(editions), builtAt));
  const first = lead ?? latest;
  if (!first) return null;
  return (
    <>
      <section
        aria-label={lead ? "Coming up" : "The latest Summit"}
        className={`ov-lead summit-dark relative isolate overflow-hidden text-ivory ${isStopped(first.dates.state) ? "summit-stopped" : "bg-atmosphere-dark"}`}
      >
        <div className="container-x py-16 sm:py-24">
          {shown.lead[first.id]}
          {also.length > 0 && (
            <div className="mt-16 sm:mt-20">
              <h2 className="text-sm text-ivory/80">Also announced</h2>
              <ul className="mt-4 border-t border-ivory/30">
                {also.map(({ id }) => (
                  <li key={id} className="border-b border-ivory/30">
                    {shown.also[id]}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
      {lead && latest && shown.latest[latest.id]}
    </>
  );
}
