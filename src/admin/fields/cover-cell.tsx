import { cache } from "react";
import type { DefaultServerCellComponentProps, Payload } from "payload";
import type { Media } from "@/payload-types";

const idOf = (value: unknown) => (value && typeof value === "object" && "id" in value ? value.id : value) as string | undefined;

type Source = "albums" | "publications";

/** One query for the whole list, however many rows ask. */
const readCovers = cache(async (payload: Payload, collection: Source) => {
  const all = { depth: 0, draft: true, pagination: false } as const;
  const used =
    collection === "albums"
      ? (await payload.find({ collection, ...all, select: { front: true } })).docs.map((doc) => idOf(doc.front))
      : (await payload.find({ collection, ...all, select: { cover: true } })).docs.map((doc) => idOf(doc.cover));
  const ids = [...new Set(used.filter(Boolean))];
  if (!ids.length) return new Map<string, Media>();
  const covers = await payload.find({ collection: "media", ...all, where: { id: { in: ids } } });
  return new Map((covers.docs as Media[]).map((cover) => [cover.id, cover]));
});

async function Cover({ collection, id, payload }: { collection: Source; id: unknown; payload: Payload }) {
  const cover = (await readCovers(payload, collection)).get(idOf(id) ?? "");
  if (!cover?.url) return <span className="escdu-muted">No cover</span>;
  // The admin is signed in, which the image optimizer is not.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="escdu-cover" src={cover.thumbnailURL || cover.url} alt="" loading="lazy" />;
}

// Payload also renders these in the editor, where there is no row.

export const PublicationCoverCell = ({ payload, rowData }: DefaultServerCellComponentProps) =>
  rowData?.id ? <Cover collection="publications" id={rowData.cover} payload={payload} /> : null;

export const AlbumCoverCell = ({ payload, rowData }: DefaultServerCellComponentProps) =>
  rowData?.id ? <Cover collection="albums" id={rowData.front} payload={payload} /> : null;

export function AlbumSizeCell({ rowData }: DefaultServerCellComponentProps) {
  if (!rowData?.id) return null;
  return <span className={rowData.photoCount ? undefined : "escdu-muted"}>{rowData.photoCount || "None yet"}</span>;
}
