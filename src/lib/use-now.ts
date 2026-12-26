"use client";

import { useCallback, useSyncExternalStore } from "react";

const LONGEST_TIMER = 2 ** 31 - 1;

/**
 * The time, for content that changes at known `moments`: the latest of them that
 * has passed. Compare it with those same moments only.
 *
 * Pages are built ahead of the visit. The first render uses the time of that
 * build, so it matches the HTML, and is corrected at once. After that the
 * component renders again only when a moment arrives, or when the visitor comes
 * back to a tab that was asleep. Nothing is asked of the server.
 */
export function useNow(moments: number[], builtAt: number) {
  const key = moments.join();
  const passedBy = useCallback(
    (time: number) => key.split(",").reduce((latest, m) => (Number(m) <= time ? Math.max(latest, Number(m)) : latest), 0),
    [key],
  );
  const subscribe = useCallback(
    (notify: () => void) => {
      let timer = 0;
      const wait = () => {
        window.clearTimeout(timer);
        const now = Date.now();
        const next = Math.min(...key.split(",").map(Number).filter((m) => m > now));
        if (next < Infinity) timer = window.setTimeout(update, Math.min(next - now, LONGEST_TIMER));
      };
      const update = () => {
        notify();
        wait();
      };
      wait();
      document.addEventListener("visibilitychange", update);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener("visibilitychange", update);
      };
    },
    [key],
  );
  return useSyncExternalStore(subscribe, () => passedBy(Date.now()), () => passedBy(builtAt));
}
