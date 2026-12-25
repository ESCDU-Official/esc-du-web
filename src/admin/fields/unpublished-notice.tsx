"use client";

import { useDocumentInfo, useFormFields } from "@payloadcms/ui";

/** Payload's editor calls every item that is not public a "Draft". This marks the ones that were public before. */
export function UnpublishedNotice() {
  const { hasPublishedDoc, isTrashed } = useDocumentInfo();
  const published = useFormFields(([fields]) => Boolean(fields.firstPublishedAt?.value));
  if (hasPublishedDoc || isTrashed || !published) return null;
  return (
    <span className="escdu-status" data-status="Unpublished">
      Unpublished
    </span>
  );
}
