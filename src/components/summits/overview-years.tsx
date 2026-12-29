"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** The end of what a visitor scrolls past before an edition counts as read: both bars, and a little of the edition. In rem. */
const READ_FROM = 11.25;
/** Long enough for a jump over many editions not to pull the row along with it. */
const SETTLED_MS = 150;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Moves the row, and only the row, when a year in it is out of sight or behind a faded end. */
function show(list: HTMLElement, link: Element) {
  const { left, right, width } = link.getBoundingClientRect();
  const frame = list.getBoundingClientRect();
  const faded = parseFloat(getComputedStyle(list).scrollPaddingLeft) || 0;
  if (left >= frame.left + faded && right <= frame.right - faded) return;
  list.scrollTo({ left: list.scrollLeft + left - frame.left - (frame.width - width) / 2, behavior: calm() ? "instant" : "smooth" });
}

/**
 * The years of a long archive, under the navigation bar. It marks the edition
 * that is being read, and keeps that year in view. The row only ever moves
 * itself, never the page, and only when the year would be out of sight.
 */
export function Years({ editions }: { editions: { id: string; year: number }[] }) {
  const [current, setCurrent] = useState<string>();
  const [more, setMore] = useState({ after: false, before: false });
  const row = useRef<HTMLUListElement>(null);

  // The first edition below the bars is the one being read.
  useEffect(() => {
    const seen = new Set<string>();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) seen[isIntersecting ? "add" : "delete"](target.id);
        setCurrent(editions.find(({ id }) => seen.has(id))?.id);
      },
      { rootMargin: `-${Math.round(READ_FROM * rem)}px 0px 0px 0px` },
    );
    for (const { id } of editions) {
      const edition = document.getElementById(id);
      if (edition) observer.observe(edition);
    }
    return () => observer.disconnect();
  }, [editions]);

  // Which ends of the row have more to show.
  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const look = () => {
      const before = list.scrollLeft > 1;
      const after = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
      setMore((was) => (was.after === after && was.before === before ? was : { after, before }));
    };
    const observer = new ResizeObserver(look);
    observer.observe(list);
    list.addEventListener("scroll", look, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", look);
    };
  }, []);

  useEffect(() => {
    if (!current) return;
    const settled = window.setTimeout(() => {
      const link = row.current?.querySelector("[aria-current]");
      if (row.current && link) show(row.current, link);
    }, SETTLED_MS);
    return () => window.clearTimeout(settled);
  }, [current]);

  /** For a pointer. The keyboard reaches every year by itself, and brings it into view. */
  const turn = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.6, behavior: calm() ? "instant" : "smooth" });

  return (
    <nav aria-label="Go to a year" className="ov-jump" data-after={more.after || undefined} data-before={more.before || undefined}>
      <ul ref={row} onFocus={({ currentTarget, target }) => target.matches(":focus-visible") && show(currentTarget, target)} className="container-x">
        {editions.map(({ id, year }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === current ? "location" : undefined}>
              {year}
            </a>
          </li>
        ))}
      </ul>
      {more.before && (
        <span aria-hidden="true" className="ov-more left-0" onClick={() => turn(-1)}>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {more.after && (
        <span aria-hidden="true" className="ov-more right-0" onClick={() => turn(1)}>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
