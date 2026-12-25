"use client";

import { useRowLabel } from "@payloadcms/ui";

export function SocialRowLabel() {
  const { data, rowNumber } = useRowLabel<{ platform?: string; url?: string }>();
  const name = data?.platform ? data.platform[0].toUpperCase() + data.platform.slice(1) : `Link ${(rowNumber ?? 0) + 1}`;
  return <span>{name === "Linkedin" ? "LinkedIn" : name === "Youtube" ? "YouTube" : name}</span>;
}
