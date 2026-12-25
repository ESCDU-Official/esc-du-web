import { cache } from "react";
import type { CollectionSlug, DefaultServerCellComponentProps, Payload } from "payload";

const labels = {
  Draft: "Draft, never published",
  Published: "Published",
  Changed: "Published, with draft changes",
  Unpublished: "Unpublished",
};
export type Status = keyof typeof labels;

/** `latest` is the newest version of an item; `isLive` says whether its public record is published. */
export function statusOf(latest: { _status?: string | null; firstPublishedAt?: string | null }, isLive: boolean): Status {
  if (isLive) return latest._status === "published" ? "Published" : "Changed";
  return latest.firstPublishedAt ? "Unpublished" : "Draft";
}

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className="escdu-status" data-status={status}>
      {labels[status]}
    </span>
  );
}

/** One query for the whole list, however many rows ask. */
const getLiveIds = cache(async (payload: Payload, collection: CollectionSlug) => {
  const { docs } = await payload.find({
    collection,
    depth: 0,
    pagination: false,
    select: {},
    where: { _status: { equals: "published" } },
  });
  return new Set(docs.map((doc) => doc.id));
});

/**
 * The status column in lists. Payload's own wording looks at the version
 * history, so it calls an unpublished item "Draft (has published version)".
 * This looks at the public record instead.
 */
export async function StatusCell({ collectionSlug, payload, rowData }: DefaultServerCellComponentProps) {
  const liveIds = await getLiveIds(payload, collectionSlug);
  return <StatusPill status={statusOf(rowData, liveIds.has(rowData.id))} />;
}
