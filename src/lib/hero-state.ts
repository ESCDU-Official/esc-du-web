"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the homepage hero (including its pinned scroll sequence) is still
 * behind the navigation bar. Written by the Hero from a ScrollTrigger it
 * creates right after its own pin — so the measurement always includes the
 * pin spacer — and read by the Navbar. Changes only when the boundary is
 * crossed, never per frame.
 */
let behind = false;
const listeners = new Set<() => void>();

export function setHeroBehindNav(value: boolean) {
  if (value === behind) return;
  behind = value;
  listeners.forEach((l) => l());
}

export function useHeroBehindNav() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => behind,
    () => false,
  );
}
