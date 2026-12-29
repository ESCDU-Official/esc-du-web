"use client";

const REVEAL = "escdu:reveal";

/**
 * Told to a part of the page just before a link leads to it, so that whatever
 * keeps it closed can open. Returns false when it was shown another way, as a
 * profile is, and there is nothing to scroll to.
 */
export const revealTarget = (target: Element) => target.dispatchEvent(new CustomEvent(REVEAL, { bubbles: true, cancelable: true }));

/** Listens on `within` for links that lead somewhere inside it. */
export function onReveal(within: EventTarget, listen: (target: Element, event: Event) => void) {
  const heard = (event: Event) => listen(event.target as Element, event);
  within.addEventListener(REVEAL, heard);
  return () => within.removeEventListener(REVEAL, heard);
}
