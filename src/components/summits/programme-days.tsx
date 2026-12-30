"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { ArrowRight } from "lucide-react";
import { dhakaDay } from "@/lib/event-times";
import { onReveal } from "@/lib/reveal-target";

export type ProgrammeDay = {
  /** "2024-02-15", or "undated". Kept in the page's address. */
  key: string;
  /** "Thursday, 15 February 2024". */
  label: string;
  day?: string;
  month?: string;
  weekday?: string;
  count: string;
};

const listen = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  return () => window.removeEventListener("popstate", notify);
};
const never = () => () => {};

/**
 * One day of the programme at a time. All days are in the page, and the
 * browser's search opens the right one. The day is kept in the address, so
 * Back returns to it and it can be shared. During a Summit, today comes first.
 */
export function ProgrammeDays({ days, panels }: { days: ProgrammeDay[]; panels: React.ReactNode[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const address = useSyncExternalStore(listen, () => new URLSearchParams(window.location.search).get("day") ?? "", () => "");
  const today = useSyncExternalStore(never, () => dhakaDay(Date.now()) ?? "", () => "");
  const at = (key: string | null) => days.findIndex((day) => day.key === key);
  const current = Math.max(0, [picked, address, today].map(at).find((i) => i >= 0) ?? 0);

  const pick = (i: number, hash = "") => {
    setPicked(days[i].key);
    window.history.replaceState(null, "", `?day=${days[i].key}${hash}`);
  };
  const keyed = (event: React.KeyboardEvent) => {
    const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: days.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const i = (to + days.length) % days.length;
    flushSync(() => pick(i));
    document.getElementById(`day-${days[i].key}`)?.focus();
  };
  const next = (i: number) => {
    flushSync(() => pick(i));
    const tab = document.getElementById(`day-${days[i].key}`);
    tab?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ behavior: "instant" });
  };

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const dayOf = (target: EventTarget | null) => days.findIndex(({ key }) => key === (target as Element | null)?.closest<HTMLElement>("[data-day]")?.dataset.day);
    const show = (target: EventTarget | null) => {
      const i = dayOf(target);
      if (i >= 0 && i !== current) flushSync(() => pick(i, window.location.hash));
    };
    // React only knows "hidden" itself. This value lets the browser's search find what is inside.
    for (const panel of element.querySelectorAll("[data-day][hidden]")) panel.setAttribute("hidden", "until-found");
    const found = (event: Event) => show(event.target);
    element.addEventListener("beforematch", found);
    const stop = onReveal(element, show);
    return () => {
      element.removeEventListener("beforematch", found);
      stop();
    };
  });
  // Going Back brings the address of another day, which then counts.
  useEffect(() => listen(() => setPicked(null)), []);

  return (
    <div ref={box} className="summit-target">
      <div role="tablist" aria-label="Days of the programme" onKeyDown={keyed} className="summit-days">
        {days.map(({ count, day, key, month, weekday }, i) => (
          <button
            key={key}
            id={`day-${key}`}
            type="button"
            role="tab"
            aria-selected={i === current}
            aria-controls={`programme-${key}`}
            tabIndex={i === current ? 0 : -1}
            onClick={() => pick(i)}
            className="summit-day"
          >
            <span className="text-sm text-charcoal/75">
              {weekday ?? "Date"}
              {key === today && <strong className="font-medium text-forest"> · Today</strong>}
            </span>
            <span className="summit-day-number">{day ?? "—"}</span>
            <span className="text-sm">
              {month ?? "not given"}
              <span className="sr-only">, {count}</span>
            </span>
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div key={days[i].key} id={`programme-${days[i].key}`} role="tabpanel" aria-labelledby={`day-${days[i].key}`} data-day={days[i].key} hidden={i !== current}>
          {panel}
          {days[i + 1] && (
            <p className="summit-next pt-10">
              <button type="button" onClick={() => next(i + 1)} className="group inline-flex items-baseline gap-3 py-1 text-left font-serif text-2xl tracking-tight text-forest">
                <span>
                  <span className="mr-2 font-sans text-sm tracking-normal text-charcoal/75">Next</span>
                  {days[i + 1].label}
                </span>
                <ArrowRight className="size-5 shrink-0 self-center transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
