import type { DefaultServerCellComponentProps } from "payload";

const inDhaka = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...options });
const day = inDhaka({ day: "numeric", month: "short", year: "numeric" });
const time = inDhaka({ hour: "numeric", minute: "2-digit", hour12: true });

/** The "Last changed" column. The time goes below the day where there is little room. Versions show the seconds too. */
export function ChangedCell({ cellData }: DefaultServerCellComponentProps) {
  if (!cellData) return null;
  const date = new Date(cellData as string);
  return (
    <span className="escdu-when">
      <span>{day.format(date)},</span> <span>{time.format(date)}</span>
    </span>
  );
}

const NAMED = 2;

/** The "Authors" column: who they are. Payload would only count them. */
export function NamesCell({ cellData }: DefaultServerCellComponentProps) {
  const names = (Array.isArray(cellData) ? cellData : []).flatMap(({ name }: { name?: string | null }) => name?.trim() || []);
  if (!names.length) return <span className="escdu-muted">Not filled in</span>;
  return <span>{names.slice(0, NAMED).join(", ") + (names.length > NAMED ? ` and ${names.length - NAMED} more` : "")}</span>;
}
