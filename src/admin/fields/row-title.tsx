"use client";

import { useRowLabel } from "@payloadcms/ui";

const cut = (text: string) => (text.length > 90 ? `${text.slice(0, 90).trimEnd()} …` : text);

/** Names a list row after its own text, or numbers it while that is empty. */
export function RowTitle({ noun }: { noun: string }) {
  const { data, rowNumber } = useRowLabel<{ caption?: string; label?: string; text?: string; title?: string; year?: number }>();
  const text = data?.title || data?.label || data?.caption || data?.text;
  // A photograph's year is text and has a caption. Only a highlight is known by its year.
  const year = typeof data?.year === "number" && `${data.year}: `;
  return (
    <span>
      {text && year}
      {text ? cut(text) : `${noun} ${(rowNumber ?? 0) + 1}`}
    </span>
  );
}
