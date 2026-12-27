"use client";

import { useEffect } from "react";

const SETTLES_MS = 4000;

/**
 * Only while a committee or an issue is tried out on the homepage: keeps its section in place
 * while the pinned sections above it take their final height. It stops as soon
 * as the administrator scrolls, and touches neither GSAP nor Lenis.
 */
export function PreviewScroll() {
  useEffect(() => {
    const section = ["#committee", "#publications"].find((hash) => hash === location.hash);
    if (location.pathname !== "/" || !section) return;
    const settle = () => {
      const target = document.querySelector(section);
      if (!target) return;
      const gap = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (Math.abs(target.getBoundingClientRect().top - gap) > 4) target.scrollIntoView({ behavior: "instant" });
    };
    const timer = window.setInterval(settle, 200);
    const stop = () => {
      window.clearInterval(timer);
      window.clearTimeout(end);
      for (const name of inputs) window.removeEventListener(name, stop);
    };
    const end = window.setTimeout(stop, SETTLES_MS);
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    for (const name of inputs) window.addEventListener(name, stop, { passive: true });
    return stop;
  }, []);
  return null;
}
