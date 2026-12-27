import { cache } from "react";
import type { DefaultServerCellComponentProps, Payload } from "payload";
import type { Media } from "@/payload-types";

const idOf = (value: unknown) => (value && typeof value === "object" && "id" in value ? value.id : value) as string | undefined;

/** One query for the whole list, however many rows ask. */
const readCovers = cache(async (payload: Payload) => {
  const { docs } = await payload.find({ collection: "publications", depth: 0, draft: true, pagination: false, select: { cover: true } });
  const ids = [...new Set(docs.map((doc) => idOf(doc.cover)).filter(Boolean))];
  if (!ids.length) return new Map<string, Media>();
  const covers = await payload.find({ collection: "media", depth: 0, draft: true, pagination: false, where: { id: { in: ids } } });
  return new Map((covers.docs as Media[]).map((cover) => [cover.id, cover]));
});

/** The "Cover" column. */
export async function CoverCell({ payload, rowData }: DefaultServerCellComponentProps) {
  // Payload also renders this in the editor, where there is no row.
  if (!rowData?.id) return null;
  const cover = (await readCovers(payload)).get(idOf(rowData.cover) ?? "");
  if (!cover?.url) return <span className="escdu-muted">No cover</span>;
  // The admin is signed in, which the image optimizer is not.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="escdu-cover" src={cover.thumbnailURL || cover.url} alt="" loading="lazy" />;
}

/** The "Reading" column. */
export function ReadingCell({ rowData }: DefaultServerCellComponentProps) {
  if (!rowData?.id) return null;
  const ways = [rowData.pdf && "PDF", rowData.readingLink && "Link"].filter(Boolean);
  return <span className={ways.length ? undefined : "escdu-muted"}>{ways.join(" and ") || "Not available"}</span>;
}
