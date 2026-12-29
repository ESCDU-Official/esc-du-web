"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown } from "lucide-react";
import { onReveal } from "@/lib/reveal-target";

/**
 * The rest of a long list. It is in the page from the start, for search engines
 * and for the browser's own search, which opens it. Pictures in it are only
 * loaded once it is open.
 */
export function Rest({ children, label, on = "light" }: { children: React.ReactNode; label: string; on?: "dark" | "light" }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (!element || open) return;
    // React only knows "hidden" itself. This value lets the browser's search find what is inside.
    element.setAttribute("hidden", "until-found");
    const show = () => setOpen(true);
    element.addEventListener("beforematch", show);
    const stop = onReveal(element, () => flushSync(show));
    return () => {
      element.removeEventListener("beforematch", show);
      stop();
    };
  }, [open]);

  const show = () => {
    flushSync(() => setOpen(true));
    // The button is gone, so the first of the new ones takes the focus.
    const first = box.current?.querySelector<HTMLElement>("a, button, summary, li");
    if (first && !first.matches("a, button, summary")) first.tabIndex = -1;
    first?.focus({ preventScroll: true });
  };

  return (
    <>
      <div ref={box} hidden={!open} data-rest>
        {children}
      </div>
      {!open && (
        <button
          type="button"
          onClick={show}
          className={`mt-10 inline-flex items-center gap-3 rounded-full border px-6 py-3.5 text-sm font-medium transition-colors duration-300 ${
            on === "dark" ? "border-ivory/40 text-ivory hover:border-ivory hover:bg-ivory hover:text-forest-deep" : "border-charcoal/45 text-charcoal hover:border-forest hover:bg-forest hover:text-ivory"
          }`}
        >
          {label}
          <ChevronDown className="size-4" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
