"use client";

import { useFormFields, useRowLabel } from "@payloadcms/ui";

/** "3. Fariha Afrin, Treasurer", so that a closed row says who is in it. */
export function MemberTitle() {
  const { data, rowNumber } = useRowLabel<{ name?: string; position?: string }>();
  const who = [data?.name, data?.position].filter(Boolean).join(", ");
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {who || "New member"}
    </span>
  );
}

export function MemberCount() {
  const count = useFormFields(([fields]) => fields.members?.rows?.length ?? 0);
  return <p className="escdu-count">{count === 1 ? "1 member" : `${count || "No"} members`}</p>;
}
