"use client";

import { useSyncExternalStore } from "react";
import { useNow } from "@/lib/use-now";

const never = () => () => {};

/**
 * Shows a price only until it is too old. The page may have been built, or kept
 * by a browser, long before. So nothing is seen until the browser has compared
 * the day with its own clock. The space is kept meanwhile.
 */
export function WhilePriced({ children, ends }: { children: React.ReactNode; ends: number }) {
  const ready = useSyncExternalStore(never, () => true, () => false);
  const now = useNow([ends], 0);
  if (ready && now >= ends) return null;
  return <div className={ready ? undefined : "invisible"}>{children}</div>;
}
