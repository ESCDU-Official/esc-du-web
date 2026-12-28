"use client";

import { useReducer, useSyncExternalStore } from "react";

/**
 * Choices kept in the page's address, as in the event list: Back returns to
 * the same view, and the address can be shared. The page itself stays static:
 * the browser reads the address, and the server renders it without choices.
 */
export function useAddressSearch(onReturn?: () => void) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const search = useSyncExternalStore(
    (notify) => {
      const returned = () => {
        onReturn?.();
        notify();
      };
      window.addEventListener("popstate", returned);
      return () => window.removeEventListener("popstate", returned);
    },
    () => window.location.search,
    () => "",
  );
  const replace = (next: URLSearchParams) => {
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
    refresh();
  };
  return [new URLSearchParams(search), replace] as const;
}
