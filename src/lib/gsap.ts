"use client";

/**
 * Single entry point for GSAP so plugins are registered exactly once.
 * Import { gsap, ScrollTrigger, useGSAP } from here, never from "gsap" directly.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

/** Breakpoints shared with gsap.matchMedia(). */
export const MEDIA = {
  desktopMotion: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
  anyMotion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
} as const;

export { gsap, ScrollTrigger, useGSAP };
