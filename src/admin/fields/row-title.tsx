"use client";

import { useRowLabel } from "@payloadcms/ui";

/** Names a list row after its own text, or numbers it while that is empty. */
export function RowTitle({ noun }: { noun: string }) {
  const { data, rowNumber } = useRowLabel<{ caption?: string; label?: string; title?: string }>();
  return <span>{data?.title || data?.label || data?.caption || `${noun} ${(rowNumber ?? 0) + 1}`}</span>;
}
