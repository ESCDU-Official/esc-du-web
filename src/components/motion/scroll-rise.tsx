"use client";

import { useRef } from "react";
import { gsap, MEDIA, useGSAP } from "@/lib/gsap";

/**
 * Layered entrance in depth: content tilts up from a shallow 3D angle and
 * settles as it scrolls into place. Scrubbed, so it reverses on the way up.
 */
export function ScrollRise({
  children,
  className = "",
  tilt = 16,
}: {
  children: React.ReactNode;
  className?: string;
  tilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.anyMotion, () => {
        gsap.fromTo(
          "[data-rise]",
          { rotateX: tilt, y: 90, opacity: 0.25, transformOrigin: "50% 100%" },
          {
            rotateX: 0,
            y: 0,
            opacity: 1,
            ease: "power1.out",
            scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 55%", scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={`[perspective:1400px] ${className}`}>
      <div data-rise>{children}</div>
    </div>
  );
}
