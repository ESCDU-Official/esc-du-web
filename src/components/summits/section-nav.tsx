"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export type PageSection = { id: string; label: string };

/** Stays under the navigation bar while a long edition is read, and shows which part is on screen. */
export function SectionNav({ sections, title }: { sections: PageSection[]; title: string }) {
  const [current, setCurrent] = useState<string>();
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const seen = new Set<string>();
    // A line a third of the way down the window: the section that crosses it is the one being read.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) seen[isIntersecting ? "add" : "delete"](target.id);
        setCurrent(sections.findLast(({ id }) => seen.has(id))?.id);
      },
      { rootMargin: "-33% 0px -66% 0px" },
    );
    for (const { id } of sections) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!bar.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <nav ref={bar} aria-label="On this page" className="summit-bar sticky top-16 z-30 border-b border-charcoal/15 bg-ivory">
      <div className="container-x flex min-h-13 items-center gap-8">
        <p className="hidden shrink-0 font-serif text-lg tracking-tight xl:block">{title}</p>
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="on-this-page"
          onClick={() => setOpen(!open)}
          className="flex min-h-13 w-full items-center justify-between gap-4 text-left text-sm focus-visible:outline-offset-[-4px] xl:hidden"
        >
          <span>
            <span className="text-charcoal/75">On this page</span>
            <span className="ml-3 font-medium text-forest">{sections.find(({ id }) => id === current)?.label}</span>
          </span>
          <ChevronDown className={`size-4 shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        <ul
          id="on-this-page"
          onClick={(event) => (event.target as Element).closest("a") && setOpen(false)}
          className={`${open ? "grid" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-8rem)] grid-cols-2 gap-x-6 overflow-y-auto border-y border-charcoal/15 bg-ivory px-[clamp(1.25rem,4vw,3.5rem)] py-3 shadow-[0_30px_40px_-30px_rgb(10_31_21/0.4)] sm:grid-cols-3 xl:static xl:ml-auto xl:flex xl:max-h-none xl:gap-6 xl:overflow-visible xl:border-0 xl:p-0 xl:shadow-none`}
        >
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={id === current ? "location" : undefined}
                className="relative flex min-h-11 items-center text-sm text-charcoal/80 transition-colors duration-300 hover:text-forest aria-[current]:font-medium aria-[current]:text-forest xl:min-h-13 xl:after:absolute xl:after:inset-x-0 xl:after:-bottom-px xl:after:h-0.5 xl:after:origin-left xl:after:scale-x-0 xl:after:bg-crimson xl:after:transition-transform xl:after:duration-500 xl:after:ease-editorial xl:aria-[current]:after:scale-x-100"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
