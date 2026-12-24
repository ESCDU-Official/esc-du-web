"use client";

import type Lenis from "lenis";

/** The page's Lenis instance, when one is running (desktop wheel, motion allowed). */
let instance: Lenis | null = null;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};
export const getLenis = () => instance;
