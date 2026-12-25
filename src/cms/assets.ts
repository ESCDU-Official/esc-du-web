import type { CollectionSlug, FlattenedField, PayloadRequest } from "payload";

/**
 * Upload collections whose files are published together with the content that
 * uses them. The PDF collection joins this list when document storage exists.
 */
export const ASSET_COLLECTIONS = ["media"] as const satisfies CollectionSlug[];
type AssetCollection = (typeof ASSET_COLLECTIONS)[number];

export type AssetReference = { collection: AssetCollection; id: number | string; path: string };

type Data = Record<string, unknown>;
const isAsset = (slug: unknown): slug is AssetCollection => (ASSET_COLLECTIONS as readonly unknown[]).includes(slug);
const isData = (value: unknown): value is Data => typeof value === "object" && value !== null;
const idOf = (value: unknown) => (isData(value) ? value.id : value) as number | string | null | undefined;

function* inRichText(node: unknown, path: string): Generator<AssetReference> {
  if (Array.isArray(node)) {
    for (const child of node) yield* inRichText(child, path);
  } else if (isData(node)) {
    if (node.type === "upload" && isAsset(node.relationTo)) {
      const id = idOf(node.value);
      if (id) yield { collection: node.relationTo, id, path };
    }
    for (const child of Object.values(node)) if (isData(child)) yield* inRichText(child, path);
  }
}

/** Every image or file that `data` refers to, read from the field definitions so none is forgotten. */
export function* assetsIn(fields: FlattenedField[], data: unknown, prefix = ""): Generator<AssetReference> {
  if (!isData(data)) return;
  for (const field of fields) {
    const value = data[field.name];
    const path = prefix + field.name;
    if (value === null || value === undefined) continue;

    if (field.type === "upload" || field.type === "relationship") {
      for (const item of Array.isArray(value) ? value : [value]) {
        const many = Array.isArray(field.relationTo);
        const collection = many ? (item as Data).relationTo : field.relationTo;
        const id = idOf(many ? (item as Data).value : item);
        if (isAsset(collection) && id) yield { collection, id, path };
      }
    } else if (field.type === "richText") {
      yield* inRichText(value, path);
    } else if (field.type === "blocks" && Array.isArray(value)) {
      for (const [i, row] of value.entries()) {
        const block = field.blocks.find((b) => b.slug === (row as Data).blockType);
        if (block) yield* assetsIn(block.flattenedFields, row, `${path}.${i}.`);
      }
    } else if (field.type === "array" && Array.isArray(value)) {
      for (const [i, row] of value.entries()) yield* assetsIn(field.flattenedFields, row, `${path}.${i}.`);
    } else if ("flattenedFields" in field) {
      yield* assetsIn(field.flattenedFields, value, `${path}.`);
    }
  }
}

export type AssetUse = { label: string; title: string; href: string; live: boolean };

/**
 * Where an asset is used: in live content, or in the latest draft of anything,
 * including items in the trash, because those can be restored.
 */
export async function findAssetUses(req: PayloadRequest, collection: AssetCollection, id: number | string): Promise<AssetUse[]> {
  const { payload } = req;
  const admin = payload.config.routes.admin;
  const uses = new Map<string, AssetUse>();
  const check = (fields: FlattenedField[], data: unknown, use: AssetUse) => {
    for (const asset of assetsIn(fields, data)) {
      if (asset.collection === collection && String(asset.id) === String(id)) {
        uses.set(use.href, { ...use, live: use.live || Boolean(uses.get(use.href)?.live) });
        return;
      }
    }
  };

  // One query at a time: they may share a transaction.
  for (const config of payload.config.collections) {
    if (!config.versions?.drafts || isAsset(config.slug)) continue;
    const all = { collection: config.slug, depth: 0, pagination: false, req, trash: true } as const;
    const latest = await payload.find({ ...all, draft: true });
    const live = await payload.find({ ...all, where: { _status: { equals: "published" } } });
    for (const [docs, isLive] of [[latest.docs, false], [live.docs, true]] as const) {
      for (const doc of docs as unknown as Data[]) {
        const trashed = Boolean(doc.deletedAt);
        check(config.flattenedFields, doc, {
          label: String(config.labels.singular),
          title: `${doc[config.admin.useAsTitle ?? "id"] || "Untitled"}${trashed ? " (in the trash)" : ""}`,
          href: `${admin}/collections/${config.slug}/${trashed ? "trash/" : ""}${doc.id}`,
          live: isLive && !trashed,
        });
      }
    }
  }
  for (const config of payload.config.globals) {
    if (!config.versions?.drafts) continue;
    const use = { label: "Settings", title: String(config.label), href: `${admin}/globals/${config.slug}` };
    const latest = await payload.findGlobal({ slug: config.slug, depth: 0, draft: true, req });
    const live = await payload.findGlobal({ slug: config.slug, depth: 0, req });
    check(config.flattenedFields, latest, { ...use, live: false });
    if ((live as unknown as Data)._status === "published") check(config.flattenedFields, live, { ...use, live: true });
  }
  return [...uses.values()];
}
