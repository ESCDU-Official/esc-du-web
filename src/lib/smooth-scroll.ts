"use client";

import type Lenis from "lenis";

/** The page's Lenis instance, when one is running (desktop wheel, motion allowed). */
let instance: Lenis | null = null;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};
export const getLenis = () => instance;

const JUMP = "escdu:jump";
/** Said when a link is about to move the page to another part of it, so that an open menu can make room first. */
export const announceJump = () => void window.dispatchEvent(new Event(JUMP));
export function onJump(listener: () => void) {
  window.addEventListener(JUMP, listener);
  return () => window.removeEventListener(JUMP, listener);
}
