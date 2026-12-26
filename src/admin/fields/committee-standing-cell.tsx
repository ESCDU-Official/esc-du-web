import { cache } from "react";
import type { DefaultServerCellComponentProps, Payload } from "payload";
import { standingOf, type Standing } from "@/cms/current-committee";
import type { Committee } from "@/payload-types";

const labels: Record<Standing, string> = {
  current: "Current",
  former: "Former",
  waiting: "Not shown yet",
  unchosen: "Not shown yet",
  private: "Not public",
};

/** Two queries for the whole list, however many rows ask. */
const read = cache(async (payload: Payload) => {
  const { docs } = await payload.find({
    collection: "committees",
    depth: 0,
    pagination: false,
    select: { endYear: true, startYear: true },
    where: { _status: { equals: "published" } },
  });
  const { committee } = await payload.findGlobal({ slug: "current-committee", depth: 0 });
  const live = new Map((docs as Committee[]).map((doc) => [doc.id, doc]));
  return { live, current: live.get(committee as string) ?? null };
});

/** The "Place on the website" column. */
export async function CommitteeStandingCell({ payload, rowData }: DefaultServerCellComponentProps) {
  // Payload also renders this in the editor, where there is no row.
  if (!rowData?.id) return null;
  const { current, live } = await read(payload);
  const record = live.get(rowData.id);
  const standing = record ? standingOf(record, true, current) : "private";
  return (
    <span className="escdu-status" data-status={standing === "current" ? "Published" : undefined}>
      {labels[standing]}
    </span>
  );
}
