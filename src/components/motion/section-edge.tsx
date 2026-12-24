"use client";

import { useRef } from "react";
import { gsap, MEDIA, useGSAP } from "@/lib/gsap";

/**
 * A soft dome on a section's top edge that rises into the section above and
 * flattens as the section scrolls up into place — the page reads as one
 * surface being drawn upward rather than stacked boxes. Scrubbed (reversible).
 * Place as the first child of a `relative` section that does not clip its
 * y-overflow; `fill` must match the section's top colour.
 */
export function SectionEdge({ fill, className = "" }: { fill: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.anyMotion, () => {
        gsap.fromTo(
          ref.current,
          { scaleY: 1 },
          {
            scaleY: 0,
            ease: "none",
            scrollTrigger: {
              trigger: ref.current!.parentElement,
              start: "top bottom",
              end: "top 30%",
              scrub: true,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-px z-[1] h-[clamp(56px,9vw,150px)] origin-bottom -translate-y-full motion-reduce:hidden ${className}`}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="block h-full w-full">
        <path d="M0 100 C 22 4, 78 4, 100 100 Z" fill={fill} />
      </svg>
    </div>
  );
}
