"use client";

import { useCallback, useEffect, useReducer, useRef, useSyncExternalStore } from "react";

const MARK = "escduPhoto";
const isMarked = () => Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);

/**
 * Which photograph is open, kept in the page's address as ?photo=3. Opening one
 * adds a step to the browser's history, so Back closes it and stays on the
 * album; moving to another one changes that step instead of adding more. A
 * shared link opens the same photograph.
 */
export function useOpenPhoto(count: number) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const closing = useRef(false);
  const search = useSyncExternalStore(
    (notify) => {
      window.addEventListener("popstate", notify);
      return () => window.removeEventListener("popstate", notify);
    },
    () => window.location.search,
    () => "",
  );
  const number = Number(new URLSearchParams(search).get("photo"));
  const opened = Number.isInteger(number) && number >= 1 && number <= count ? number - 1 : null;

  useEffect(() => {
    closing.current = false;
  }, [opened]);

  const open = useCallback((i: number) => {
    window.history.pushState({ [MARK]: true }, "", `?photo=${i + 1}`);
    refresh();
  }, []);
  const show = useCallback((i: number) => {
    if (closing.current) return;
    window.history.replaceState({ [MARK]: isMarked() }, "", `?photo=${i + 1}`);
    refresh();
  }, []);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    // Opened from this page: take that step back. Opened by a link: there is no step to take back.
    if (isMarked()) return window.history.back();
    window.history.replaceState(null, "", window.location.pathname);
    refresh();
  }, []);
  return { close, open, opened, show };
}
