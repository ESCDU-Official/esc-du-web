"use client";

import { useFormFields } from "@payloadcms/ui";

/** Counts characters (not bytes, so Bangla counts fairly) against a comfortable length. */
export function CharacterCount({ ideal, path }: { ideal: number; path: string }) {
  const value = useFormFields(([fields]) => fields[path]?.value);
  const length = typeof value === "string" ? Array.from(value.trim()).length : 0;
  if (!length) return null;
  return (
    <p className="escdu-count" data-long={length > ideal || undefined}>
      {length} of about {ideal} characters{length > ideal && ": may be cut short"}
    </p>
  );
}
