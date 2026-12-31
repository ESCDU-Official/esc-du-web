import { APIError, type CollectionSlug, type Field, type FlattenedField, type PayloadRequest, type Where } from "payload";
import { nobody } from "./access";

/**
 * Upload collections whose files are published together with the content that
 * uses them.
 */
export const ASSET_COLLECTIONS = ["media", "documents"] as const satisfies CollectionSlug[];
type AssetCollection = (typeof ASSET_COLLECTIONS)[number];

export type AssetReference = {
  collection: AssetCollection;
  id: number | string;
  path: string;
  /** In a section that is switched off, so not on the website even when the rest is published. */
  off?: boolean;
};
type Asset = Pick<AssetReference, "collection" | "id">;
export const assetKey = ({ collection, id }: { collection: string; id: unknown }) => `${collection}:${id}`;

/** One `where` per collection, so that many files take as many queries as one file. */
export function assetQueries(assets: Iterable<Asset>) {
  const ids = new Map<AssetCollection, Set<number | string>>();
  for (const { collection, id } of assets) ids.set(collection, (ids.get(collection) ?? new Set()).add(id));
  return [...ids].map(([collection, set]) => ({ collection, where: { id: { in: [...set] } } }));
}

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

/**
 * Every image or file that `data` refers to, read from the field definitions so
 * none is forgotten. A group can name its on/off checkbox in `custom.switch`, and
 * a file that is only shown with certain other values can tell so in `custom.shownWith`.
 */
export function* assetsIn(fields: FlattenedField[], data: unknown, prefix = ""): Generator<AssetReference> {
  if (!isData(data)) return;
  for (const field of fields) {
    const value = data[field.name];
    const path = prefix + field.name;
    if (value === null || value === undefined) continue;

    if (field.type === "upload" || field.type === "relationship") {
      const off = field.custom?.shownWith ? !field.custom.shownWith(data) : undefined;
      for (const item of Array.isArray(value) ? value : [value]) {
        const many = Array.isArray(field.relationTo);
        const collection = many ? (item as Data).relationTo : field.relationTo;
        const id = idOf(many ? (item as Data).value : item);
        if (isAsset(collection) && id) yield { collection, id, path, ...(off && { off }) };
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
      const off = Boolean(field.custom?.switch) && !(value as Data)[field.custom!.switch];
      for (const asset of assetsIn(field.flattenedFields, value, `${path}.`)) yield off ? { ...asset, off } : asset;
    }
  }
}

/** The images and files that visitors see when `data` is published. */
export const visibleAssets = (fields: FlattenedField[], data: unknown) =>
  [...assetsIn(fields, data)].filter((asset) => !asset.off);

/** Changes whenever `claimRecords` holds the record. It has no meaning of its own. */
export const assetClaimField: Field = {
  name: "claim",
  type: "text",
  access: { create: nobody, read: nobody, update: nobody },
  admin: { hidden: true },
};

/** MongoDB undid this change because another one reached the same record first. */
export const isWriteConflict = (err: unknown) =>
  Boolean((err as { errorLabels?: string[] }).errorLabels?.includes("TransientTransactionError"));

/** Holds records until this transaction ends: a second transaction that also claims one of them is refused. */
export async function claimRecords(req: PayloadRequest, query: { collection: CollectionSlug; where: Where }, busy: string) {
  try {
    // `updatedAt: null` leaves the date alone.
    await req.payload.db.updateMany({ ...query, data: { claim: crypto.randomUUID(), updatedAt: null }, req, returning: false });
  } catch (err) {
    if (!isWriteConflict(err)) throw err;
    throw new APIError(busy, 409, null, true);
  }
}

/**
 * Two simultaneous saves could each decide about the same file from what they
 * saw, for example one page taking a PDF offline while another publishes it.
 * So both first write to the files' records, which MongoDB allows only one of
 * them to do. The other save is undone as a whole and can be repeated.
 */
export async function claimAssets(req: PayloadRequest, assets: Asset[]) {
  for (const query of assetQueries(assets)) {
    await claimRecords(req, query, "Another change to the same file is being saved. Please try again in a moment.");
  }
}

export type AssetUse = {
  label: string;
  title: string;
  href: string;
  /** On the website now. */
  live: boolean;
  /** Published, but the website does not show it yet. Its files stay private. */
  waiting?: boolean;
};

/**
 * Where files are used: in live content, or in the latest draft of anything,
 * including items in the trash, because those can be restored. The content is
 * read once, however many files are asked about. The result is by `assetKey`.
 */
export async function findAssetUses(req: PayloadRequest, assets: Asset[]): Promise<Map<string, AssetUse[]>> {
  const { payload } = req;
  const admin = payload.config.routes.admin;
  const uses = new Map(assets.map((asset) => [assetKey(asset), new Map<string, AssetUse>()]));
  const check = (fields: FlattenedField[], data: unknown, use: AssetUse) => {
    for (const asset of assetsIn(fields, data)) {
      const found = uses.get(assetKey(asset));
      const before = found?.get(use.href);
      found?.set(use.href, { ...use, live: (use.live && !asset.off) || Boolean(before?.live), waiting: use.waiting || before?.waiting });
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
          live: isLive && !trashed && doc.shown !== false,
          waiting: isLive && !trashed && doc.shown === false,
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
  return new Map([...uses].map(([key, found]) => [key, [...found.values()]]));
}
