import type { DefaultServerCellComponentProps } from "payload";

/** The "Reading" column. */
export function ReadingCell({ rowData }: DefaultServerCellComponentProps) {
  if (!rowData?.id) return null;
  const ways = [rowData.pdf && "PDF", (rowData.readingLink || rowData.link) && "Link"].filter(Boolean);
  return <span className={ways.length ? undefined : "escdu-muted"}>{ways.join(" and ") || "Not available"}</span>;
}
