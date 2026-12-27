"use client";

import { useRowLabel } from "@payloadcms/ui";

/** "3. Inflation and food prices, by Fariha Afrin", so that a closed row says what is in it. */
export function ArticleTitle() {
  const { data, rowNumber } = useRowLabel<{ authors?: string; title?: string }>();
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {data?.title || "New article"}
      {data?.authors && `, by ${data.authors}`}
    </span>
  );
}

export function CreditTitle() {
  const { data } = useRowLabel<{ names?: string; role?: string }>();
  return <span>{[data?.role, data?.names].filter(Boolean).join(": ") || "New credit"}</span>;
}
