import type { DefaultServerCellComponentProps } from "payload";
import type { SummitOutline } from "../../content/summits";

const count = (n: number | null | undefined, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);

/** The "Contents" column: "8 sessions, 29 people, 3 results, 12 files". */
export function SummitContentsCell({ rowData }: DefaultServerCellComponentProps) {
  if (!rowData?.id) return null;
  const { files, people, results, sessions } = (rowData.outline ?? {}) as SummitOutline;
  const parts = [...count(sessions, "session", "sessions"), ...count(people, "person", "people"), ...count(results, "result", "results"), ...count(files, "file", "files")];
  return <span className={parts.length ? undefined : "escdu-muted"}>{parts.join(", ") || "None yet"}</span>;
}
