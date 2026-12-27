"use client";

import { useConfig, useField } from "@payloadcms/ui";
import { useEffect, useState } from "react";
import { LARGE_PDF_MB } from "../../content/publications";

const MB = 1024 * 1024;
const idOf = (value: unknown) => {
  const id = value && typeof value === "object" && "id" in value ? value.id : value;
  return typeof id === "string" && id ? id : undefined;
};

/** Says how large the chosen PDF is, and advises a smaller one when it is heavy. */
export function PdfSize() {
  const { value } = useField({ path: "pdf" });
  const { config } = useConfig();
  const [file, setFile] = useState<{ id: string; size: number } | null>(null);
  const id = idOf(value);

  useEffect(() => {
    if (!id) return;
    let open = true;
    fetch(`${config.routes.api}/documents/${id}?depth=0&draft=true`, { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((pdf) => open && pdf?.filesize && setFile({ id, size: pdf.filesize }))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [config.routes.api, id]);

  if (!id || file?.id !== id) return null;
  const size = file.size / MB;
  const large = size > LARGE_PDF_MB;
  return (
    <p className="escdu-count" data-long={large || undefined} role={large ? "status" : undefined}>
      {size < 0.1 ? "Less than 0.1" : size.toFixed(1)} MB.
      {large &&
        ` This is a large file: it is slow to open on a phone, and every reader uses part of the monthly download allowance. A version under ${LARGE_PDF_MB} MB is better. You can still publish this one.`}
    </p>
  );
}
