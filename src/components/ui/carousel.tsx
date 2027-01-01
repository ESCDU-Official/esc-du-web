"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";

/**
 * Accessible horizontal carousel built on native scrolling:
 *  - touch swipe & trackpad: native, with scroll-snap
 *  - mouse: click-and-drag (a drag never triggers the link underneath)
 *  - keyboard: ←/→ (and Home/End) when the carousel has focus
 *  - previous / next buttons, slide counter and a progress bar
 * No autoplay — visitors stay in control.
 */
export function Carousel({
  label,
  children,
  slideClassName = "w-[82vw] sm:w-[22rem]",
  tone = "light",
  gap = "gap-4 sm:gap-6",
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  slideClassName?: string;
  tone?: "light" | "dark";
  gap?: string;
  className?: string;
}) {
  const slides = Children.toArray(children);
  const viewport = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0 });

  const { scrollXProgress } = useScroll({ container: viewport });
  const progress = useSpring(scrollXProgress, { stiffness: 200, damping: 30 });

  const items = () =>
    Array.from(viewport.current?.querySelectorAll<HTMLElement>("[data-slide]") ?? []);

  const sync = useCallback(() => {
    const vp = viewport.current;
    if (!vp) return;
    const els = items();
    const left = vp.scrollLeft;
    let nearest = 0;
    let best = Infinity;
    els.forEach((el, i) => {
      const d = Math.abs(el.offsetLeft - els[0].offsetLeft - left);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    setIndex(nearest);
    setAtStart(left <= 2);
    setAtEnd(left + vp.clientWidth >= vp.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const vp = viewport.current;
    if (!vp) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sync);
    };
    vp.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(vp);
    sync();
    return () => {
      vp.removeEventListener("scroll", onScroll);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [sync]);

  const goTo = (i: number) => {
    const vp = viewport.current;
    const els = items();
    if (!vp || !els.length) return;
    const target = els[Math.max(0, Math.min(els.length - 1, i))];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    vp.scrollTo({ left: target.offsetLeft - els[0].offsetLeft, behavior: reduce ? "auto" : "smooth" });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") goTo(index + 1);
    else if (e.key === "ArrowLeft") goTo(index - 1);
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(slides.length - 1);
    else return;
    e.preventDefault();
  };

  // Mouse drag-to-scroll (touch and pen use native scrolling).
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const vp = viewport.current!;
    drag.current = { active: true, moved: false, startX: e.clientX, startLeft: vp.scrollLeft };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    const vp = viewport.current!;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      vp.setPointerCapture(e.pointerId);
      vp.style.scrollSnapType = "none";
      vp.style.scrollBehavior = "auto";
      vp.dataset.dragging = "true";
    }
    if (d.moved) vp.scrollLeft = d.startLeft - dx;
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    const vp = viewport.current!;
    if (d.moved) {
      if (vp.hasPointerCapture(e.pointerId)) vp.releasePointerCapture(e.pointerId);
      // Settle on the slide in the drag direction, then restore snapping.
      const dx = e.clientX - d.startX;
      const els = items();
      const left = vp.scrollLeft;
      let i = els.findIndex((el) => el.offsetLeft - els[0].offsetLeft >= left - 1);
      if (i < 0) i = els.length - 1;
      if (dx < 0 && els[i] && els[i].offsetLeft - els[0].offsetLeft < left + 1) i += 1;
      if (dx > 0 && i > 0 && els[i].offsetLeft - els[0].offsetLeft > left + 1) i -= 1;
      goTo(i);
      window.setTimeout(() => {
        vp.style.scrollSnapType = "";
        vp.style.scrollBehavior = "";
        delete vp.dataset.dragging;
      }, 450);
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const dark = tone === "dark";
  const btn = `inline-flex size-12 items-center justify-center rounded-full border transition-[background-color,color,border-color,transform,opacity] duration-300 active:scale-90 disabled:pointer-events-none disabled:opacity-30 ${
    dark
      ? "border-ivory/25 text-ivory hover:bg-ivory hover:text-forest-deep"
      : "border-charcoal/20 text-charcoal hover:border-forest hover:bg-forest hover:text-ivory"
  }`;

  return (
    <div className={className}>
      <div
        ref={viewport}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className="scrollbar-none cursor-grab snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] data-[dragging]:cursor-grabbing"
        style={{
          scrollPaddingInline: "var(--bleed)",
          ["--bleed" as string]:
            "max(clamp(1.25rem, 4vw, 3.5rem), calc((100% - 90rem) / 2 + clamp(1.25rem, 4vw, 3.5rem)))",
        }}
      >
        <ul className={`flex w-max px-[var(--bleed)] ${gap}`}>
          {slides.map((child, i) => (
            <li
              key={i}
              data-slide
              className={`shrink-0 snap-start ${slideClassName}`}
            >
              <div role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className="h-full">
                {child}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {slides.length > 0 && (
        <div className="container-x mt-8 flex items-center gap-6 sm:mt-10">
          <p
            className={`font-serif text-lg tabular-nums ${dark ? "text-ivory" : "text-charcoal"}`}
            aria-live="polite"
          >
            {String(Math.min(index + 1, slides.length)).padStart(2, "0")}
            <span className={dark ? "text-ivory/75" : "text-charcoal/70"}>
              {" "}
              / {String(slides.length).padStart(2, "0")}
            </span>
          </p>
          <div className={`relative h-px flex-1 ${dark ? "bg-ivory/15" : "bg-charcoal/15"}`}>
            <motion.div
              className="absolute inset-0 origin-left bg-[linear-gradient(90deg,var(--color-leaf),var(--color-crimson))]"
              style={{ scaleX: progress }}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className={btn}
              onClick={() => goTo(index - 1)}
              disabled={atStart}
              aria-label={`Previous — ${label}`}
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={btn}
              onClick={() => goTo(atEnd ? index : index + 1)}
              disabled={atEnd}
              aria-label={`Next — ${label}`}
            >
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
