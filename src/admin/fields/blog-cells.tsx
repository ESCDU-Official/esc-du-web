import type { DefaultServerCellComponentProps } from "payload";

/** The "Incomplete article" column: which entries wait for lost text or details. */
export function CompletenessCell({ rowData }: DefaultServerCellComponentProps) {
  if (!rowData?.id) return null;
  return rowData.incomplete ? (
    <span className="escdu-status" data-status="Incomplete">
      Incomplete
    </span>
  ) : (
    <span className="escdu-muted">Complete</span>
  );
}
