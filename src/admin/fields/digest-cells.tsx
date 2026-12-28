import type { DefaultServerCellComponentProps } from "payload";
import { sourcesOf } from "../../content/digest";

/** The "Contents" column: "Video, PDF, 3 articles". */
export function ContentsCell({ rowData }: DefaultServerCellComponentProps) {
  if (!rowData?.id) return null;
  const sources = sourcesOf(rowData).join(", ");
  return <span className={sources ? undefined : "escdu-muted"}>{sources ? sources[0].toUpperCase() + sources.slice(1) : "None yet"}</span>;
}
