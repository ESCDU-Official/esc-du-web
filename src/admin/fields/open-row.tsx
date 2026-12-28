"use client";

import { ArrayField, UploadField, useFormFields } from "@payloadcms/ui";
import type { ArrayFieldClientProps, UploadFieldClientProps } from "payload";

/*
 * Lists inside the rows of a long list, such as the links of a session. After
 * every pause in typing Payload checks each list that is on the page, and reads
 * the whole form for each. With 40 sessions of three lists that stopped the
 * editor for more than half a second. A closed row does not show its lists, so
 * they are only there while it is open. Their content is in the form either way.
 */

/** Whether the outermost row that this field is in is open. */
export const useOpenRow = (path: string) =>
  useFormFields(([fields]) => {
    const [list, row] = path.split(".");
    return !fields[list]?.rows?.[Number(row)]?.collapsed;
  });

export function ListInRow(props: ArrayFieldClientProps) {
  return useOpenRow(props.path) ? <ArrayField {...props} /> : null;
}

export function FilesInRow(props: UploadFieldClientProps) {
  return useOpenRow(props.path) ? <UploadField {...props} /> : null;
}
