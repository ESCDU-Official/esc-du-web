import {
  APIError,
  restoreVersionOperation,
  ValidationError,
  type CollectionAfterChangeHook,
  type CollectionAfterDeleteHook,
  type CollectionBeforeChangeHook,
  type CollectionConfig,
  type CollectionSlug,
  type Endpoint,
  type Field,
  type FlattenedField,
  type GlobalAfterChangeHook,
  type GlobalBeforeChangeHook,
  type GlobalConfig,
  type GlobalSlug,
  type PayloadRequest,
  type TypeWithVersion,
} from "payload";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { Announcement, Document as Pdf, Media } from "@/payload-types";
import { nobody } from "./access";
import { afterCommit } from "./after-commit";
import { assetKey, assetQueries, claimAssets, findAssetUses, isWriteConflict, visibleAssets, type AssetReference } from "./assets";
import { checkRestoredGlobal, restoreExactly, withEmptyFields, type Restoring } from "./exact-restore";
import { setFileStatus } from "./grouped-files";
import { deleteOneFromTrash } from "./permanent-delete";
import { plainLabels, withoutInternals, withSections } from "./plain-form";
import { fieldName } from "./refusal";
import { uploadRules } from "./uploads";

/*
 * Draft and Publish, for every content type.
 *
 * Payload keeps the public record and the drafts apart: saving a draft over
 * published content only adds a version. These hooks compare the public record
 * before and after each save, and add what Payload does not do by itself:
 * publish new images with their content, refresh the website after the commit,
 * and stop version restores from taking content offline.
 */

type LiveRecord = { id?: unknown; _status?: string; deletedAt?: unknown; shown?: unknown; updatedAt?: unknown } | null | undefined;
type Entity = { collection: CollectionSlug; id: number | string } | { global: GlobalSlug };

const isLive = (record: LiveRecord) => record?._status === "published" && !record.deletedAt;
/** Published content that the website does not show yet, such as a committee waiting to take office, keeps its files private. */
const isShown = (record: LiveRecord) => isLive(record) && record?.shown !== false;
const keyOf = (entity: Entity) => ("global" in entity ? entity.global : `${entity.collection}:${entity.id}`);

/** The public record itself, never a draft. */
async function readRecord(req: PayloadRequest, entity: Entity): Promise<LiveRecord> {
  return "global" in entity
    ? await req.payload.db.findGlobal({ slug: entity.global, req })
    : await req.payload.db.findOne({ collection: entity.collection, req, where: { id: { equals: entity.id } } });
}

/** The same for many files at once, by `assetKey`. A file that no longer exists is missing from the result. */
async function readAssetRecords(req: PayloadRequest, assets: AssetReference[]) {
  const records = new Map<string, LiveRecord>();
  for (const query of assetQueries(assets)) {
    const { docs } = await req.payload.db.find<{ id: string }>({ ...query, pagination: false, req });
    for (const doc of docs) records.set(assetKey({ collection: query.collection, id: doc.id }), doc);
  }
  return records;
}

const recordsBefore = (req: PayloadRequest) =>
  (req.context.recordsBefore ??= {}) as Record<string, LiveRecord>;

/** For hooks that run after a save: was this public before it? */
export const wasLive = (req: PayloadRequest, entity: Entity) => isLive(recordsBefore(req)[keyOf(entity)]);

/** The public record as it was before this save, if there was one. */
export const liveBefore = (req: PayloadRequest, entity: Entity) => {
  const record = recordsBefore(req)[keyOf(entity)];
  return isLive(record) ? record : undefined;
};

/** Files that `withdrawUnusedAssets` is unpublishing, after checking that nothing published uses them. */
const checkedUnused = (req: PayloadRequest) => (req.context.checkedUnused ??= new Set()) as Set<string>;
export const isCheckedUnused = (req: PayloadRequest, asset: Pick<AssetReference, "collection" | "id">) =>
  checkedUnused(req).has(assetKey(asset));

const SECOND_REFRESH_MS = 10_000;

/**
 * Every public page shows the footer settings, so the whole site is refreshed.
 * Pages rebuild when next visited.
 *
 * A page that was already being built during the save has read the old content,
 * and Next.js would store it *after* the refresh and keep it. The second refresh
 * removes such a page.
 */
export const refreshWebsite = (req: PayloadRequest) =>
  afterCommit(req, "refresh website", () => {
    revalidatePath("/", "layout");
    after(async () => {
      await new Promise((resolve) => setTimeout(resolve, SECOND_REFRESH_MS));
      revalidatePath("/", "layout");
    });
  });

/** Checks the images before anything is saved, so that problems are reported against the right field. */
export async function checkAssets(req: PayloadRequest, fields: FlattenedField[], data: unknown, entity: { collection?: string; global?: string }) {
  const assets = visibleAssets(fields, data);
  if (!assets.length) return;
  const records = await readAssetRecords(req, assets);
  const drafts = new Map<string, Media | Pdf>();
  for (const { collection, where } of assetQueries(assets)) {
    const { docs } = await req.payload.find({ collection, depth: 0, draft: true, pagination: false, req, trash: true, where });
    for (const doc of docs) drafts.set(assetKey({ collection, id: doc.id }), doc);
  }

  const errors: { message: string; path: string }[] = [];
  for (const asset of assets) {
    const doc = drafts.get(assetKey(asset)) ?? (records.get(assetKey(asset)) as Media | Pdf | undefined);
    if (!doc || doc.deletedAt) {
      errors.push({ path: asset.path, message: `This ${uploadRules[asset.collection].noun} is no longer in the library. Please choose another.` });
    } else if (!("title" in doc ? doc.title : "alt" in doc ? doc.alt : "")?.trim()) {
      if (!isLive(records.get(assetKey(asset)))) {
        errors.push({ path: asset.path, message: `Add ${asset.collection === "media" ? "alt text to the image" : "a title to the PDF"} "${doc.filename}" before publishing.` });
      }
    }
  }
  if (errors.length) throw new ValidationError({ ...entity, errors, req }, req.t);
}

/**
 * Publishes the images that have never been public, in the same transaction as
 * the content. An image that is already public is left alone, even if it has a
 * draft of its own waiting. Any error undoes the content and the images together.
 */
export async function publishNewAssets(req: PayloadRequest, fields: FlattenedField[], data: unknown) {
  const assets = new Map(visibleAssets(fields, data).map((asset) => [assetKey(asset), asset]));
  if (!assets.size) return;
  const records = await readAssetRecords(req, [...assets.values()]);
  await claimAssets(req, [...assets.values()]);
  const fresh = [...assets].flatMap(([key, asset]) => (isLive(records.get(key)) ? [] : [asset]));
  await setFileStatus(req, fresh, "published");
}

/**
 * Takes files off the website, in the same transaction, once the last published
 * content that used them is unpublished, trashed or changed. The files stay in
 * the library as drafts. Files that other published content uses are left alone.
 */
export async function withdrawUnusedAssets(req: PayloadRequest, fields: FlattenedField[], before: unknown, after: unknown) {
  const dropped = new Map(visibleAssets(fields, before).map((asset) => [assetKey(asset), asset]));
  for (const asset of visibleAssets(fields, after)) dropped.delete(assetKey(asset));
  if (!dropped.size) return;
  const records = await readAssetRecords(req, [...dropped.values()]);
  const live = [...dropped.values()].filter((asset) => isLive(records.get(assetKey(asset))));
  if (!live.length) return;
  await claimAssets(req, live);
  const uses = await findAssetUses(req, live);
  const free = live.filter((asset) => !uses.get(assetKey(asset))?.some((use) => use.live));
  const checked = checkedUnused(req);
  for (const asset of free) checked.add(assetKey(asset));
  try {
    await setFileStatus(req, free, "draft");
  } finally {
    for (const asset of free) checked.delete(assetKey(asset));
  }
}

async function settle(req: PayloadRequest, entity: Entity, fields: FlattenedField[], keepLive = false) {
  const before = recordsBefore(req)[keyOf(entity)];
  const after = await readRecord(req, entity);
  delete recordsBefore(req)[keyOf(entity)];

  if (isLive(before) && !isLive(after) && !after?.deletedAt && (keepLive || req.context.restored === keyOf(entity))) {
    throw new APIError(
      keepLive
        ? "This is always shown on the website, so it cannot be unpublished. Edit it and publish again instead."
        : "Restoring this version would take the published page offline. Restore it as a draft instead.",
      409,
      null,
      true,
    );
  }
  if (isShown(after)) await publishNewAssets(req, fields, after);
  if (isShown(before)) await withdrawUnusedAssets(req, fields, before, isShown(after) ? after : null);

  const changed = String(before?.updatedAt) !== String(after?.updatedAt) || isLive(before) !== isLive(after);
  if (changed && (isLive(before) || isLive(after))) await refreshWebsite(req);
}

const beforeCollectionChange: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (operation === "update") {
    const entity = { collection: collection.slug, id: originalDoc.id };
    recordsBefore(req)[keyOf(entity)] = await readRecord(req, entity);
  }
  if (data._status === "published") {
    await checkAssets(req, collection.flattenedFields, { ...originalDoc, ...data }, { collection: collection.slug });
  }
  return data;
};

/**
 * Before the other hooks that follow a save. Payload would treat every further
 * save in this request as the restore, also the updates of files.
 */
const endRestore: CollectionAfterChangeHook = ({ collection, doc, req }) => {
  if (!req.context.isRestoringVersion) return doc;
  delete req.context.isRestoringVersion;
  req.context.restored = keyOf({ collection: collection.slug, id: doc.id });
  return doc;
};

const afterCollectionChange: CollectionAfterChangeHook = async ({ collection, doc, req }) => {
  await settle(req, { collection: collection.slug, id: doc.id }, collection.flattenedFields);
  return doc;
};

const afterCollectionDelete: CollectionAfterDeleteHook = async ({ collection, doc, req }) => {
  if (!isLive(doc)) return;
  if (isShown(doc)) await withdrawUnusedAssets(req, collection.flattenedFields, doc, null);
  await refreshWebsite(req);
};

const beforeGlobalChange: GlobalBeforeChangeHook = async ({ data, global, originalDoc, req }) => {
  recordsBefore(req)[global.slug] = await readRecord(req, { global: global.slug });
  if (data._status === "published") {
    await checkAssets(req, global.flattenedFields, { ...originalDoc, ...data }, { global: global.slug });
  }
  return data;
};

const afterGlobalChange = (keepLive: boolean): GlobalAfterChangeHook => async ({ doc, global, req }) => {
  // Payload's version restore skips the hook above, so ask the versions what was live.
  const restoring = req.context.isRestoringVersion && !(global.slug in recordsBefore(req));
  if (restoring) throw new APIError("Please restore this version from the admin panel.", 409, null, true);
  await settle(req, { global: global.slug }, global.flattenedFields, keepLive);
  return doc;
};

/** At most three, for a notice that is only seen for a moment. */
function reasonsIn(err: ValidationError) {
  const reasons = err.data.errors.map((error) => {
    const { message } = error;
    const name = fieldName(error).split(" > ").at(-1);
    return name && !message.startsWith(name) ? `${name}: ${message}` : message;
  });
  const all = [...new Set(reasons)].map((reason) => reason.replace(/\.$/, ""));
  return `${all.slice(0, 3).join(". ")}.${all.length > 3 ? ` And ${all.length - 3} more.` : ""}`;
}

/**
 * Restores a version, and says what became of it. One that may not be public
 * as it is, by the rules of today, comes back as a draft with the reason: the
 * public content then stays as it was, and the editor can put things right.
 * Each attempt is a transaction of its own, and the first is undone completely.
 */
async function restore<T>(req: PayloadRequest, asDraft: boolean, save: (draft: boolean) => Promise<T>) {
  const { context } = req;
  const attempt = async (draft: boolean, message: string) => {
    const restoring: Restoring = { draft };
    req.context = { ...context, restoring };
    const doc = await save(draft);
    const more = restoring.leftOut?.filter((sentence) => !message.includes(sentence)) ?? [];
    return { doc, message: [message, ...more.map((sentence) => `${sentence}.`)].join(" ") };
  };
  try {
    if (asDraft) return await attempt(true, "Restored as a draft.");
    try {
      return await attempt(false, "Restored and published.");
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      return await attempt(true, `Restored as a draft, not published. ${reasonsIn(err)}`);
    }
  } catch (err) {
    if (isWriteConflict(err)) throw new APIError("Another change to the same content is being saved. Please try again in a moment.", 409, null, true);
    throw err;
  }
}

/**
 * Replaces Payload's "restore version" endpoints. Payload's own would write a
 * restored draft of a global straight over the live settings, and would take a
 * published page offline when an old draft of it is restored.
 */
const restoreCollectionVersion = (slug: string): Endpoint => ({
  path: "/versions/:id",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const collection = slug as "announcements";
    const id = String(req.routeParams?.id);
    const { version } = (await req.payload.findVersionByID({ collection, id, depth: 0, overrideAccess: false, req })) as unknown as TypeWithVersion<Announcement>;
    // The Local API's restoreVersion ignores `draft` in Payload 3.97, so call what it wraps.
    const { doc, message } = await restore(req, req.searchParams.get("draft") === "true" || version._status !== "published", (draft) =>
      restoreVersionOperation({ collection: req.payload.collections[collection], id, draft, overrideAccess: false, req }),
    );
    return Response.json({ ...doc, message });
  },
});

const restoreGlobalVersion = (slug: string): Endpoint => ({
  path: "/versions/:id",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const global = slug as "site-settings";
    const id = String(req.routeParams?.id);
    const { version } = await req.payload.findGlobalVersionByID({ slug: global, id, depth: 0, overrideAccess: false, req });
    const fields = req.payload.globals.config.find((config) => config.slug === global)!.flattenedFields;
    // An ordinary save: the same checks, the same transaction, the same draft rules.
    const { doc, message } = await restore(req, req.searchParams.get("draft") === "true" || version._status !== "published", (draft) =>
      req.payload.updateGlobal({
        slug: global,
        data: { ...withEmptyFields(fields, structuredClone({ ...version })), _status: draft ? "draft" : "published" },
        draft,
        overrideAccess: false,
        req,
      }),
    );
    return Response.json({ doc, message });
  },
});

const VERSIONS_KEPT = 25;

/** Old versions are deleted in time, so the record itself remembers that it has been public. */
const rememberFirstPublication = ({ data, originalDoc }: { data: Record<string, unknown>; originalDoc?: { firstPublishedAt?: unknown } }) => ({
  ...data,
  firstPublishedAt:
    originalDoc?.firstPublishedAt ?? (data._status === "published" ? new Date().toISOString() : undefined),
});

/** Set by the hook above. A page address is locked from this moment on. */
const firstPublishedAt: Field = { name: "firstPublishedAt", label: "First published", type: "date", access: { create: nobody, update: nobody }, admin: { hidden: true } };

const publishingFields: Field[] = [
  firstPublishedAt,
  // Payload merges this into its own status field, which keeps its options, filter and sorting.
  {
    name: "_status",
    label: "Status",
    type: "select",
    options: [],
    admin: { components: { Cell: "/admin/status#StatusCell" } },
  },
  // Payload's own field, which it only adds where it is missing. Ours has a narrower cell for the lists.
  {
    name: "updatedAt",
    label: "Last changed",
    type: "date",
    index: true,
    admin: { disableBulkEdit: true, hidden: true, components: { Cell: "/admin/list-cells#ChangedCell" } },
  },
];

/**
 * Adds drafts, publishing and version history to a collection. A restored
 * version loses what was filled in after it: see cms/exact-restore.ts.
 */
export function publishable(config: CollectionConfig): CollectionConfig {
  const { admin, endpoints, fields, hooks } = config;
  return {
    ...config,
    admin: {
      // The raw data of an entry, for programmers. Editors have no use for it.
      hideAPIURL: true,
      ...admin,
      components: {
        ...admin?.components,
        beforeListTable: [{ path: "/admin/list-bar#ListBar", clientProps: { incomplete: fields.some((field) => "name" in field && field.name === "incomplete") } }],
        edit: {
          ...admin?.components?.edit,
          beforeDocumentControls: ["/admin/open-form#OpenForm", "/admin/fields/unpublished-notice#UnpublishedNotice", "/admin/editor-controls#SaveState"],
          PublishButton: "/admin/editor-controls#Publish",
        },
      },
    },
    fields: [...withoutInternals(plainLabels(withSections(fields)), config.admin?.defaultColumns), ...publishingFields],
    versions: { drafts: true, maxPerDoc: VERSIONS_KEPT },
    endpoints: [...(endpoints || []), restoreCollectionVersion(config.slug), deleteOneFromTrash(config.slug)],
    hooks: {
      ...hooks,
      beforeValidate: [restoreExactly, ...(hooks?.beforeValidate ?? [])],
      beforeChange: [...(hooks?.beforeChange ?? []), rememberFirstPublication, beforeCollectionChange],
      afterChange: [endRestore, ...(hooks?.afterChange ?? []), afterCollectionChange],
      afterDelete: [...(hooks?.afterDelete ?? []), afterCollectionDelete],
    },
  };
}

/**
 * The same for a global. Once live it stays live, because the website cannot do
 * without it: it can only be changed. A `withdrawable` one, whose page has
 * something else to show, can be unpublished like the items of a collection.
 */
export function publishableGlobal(config: GlobalConfig, { withdrawable = false } = {}): GlobalConfig {
  const { admin, endpoints, fields, hooks } = config;
  return {
    ...config,
    admin: {
      // The raw data of an entry, for programmers. Editors have no use for it.
      hideAPIURL: true,
      ...admin,
      components: {
        ...admin?.components,
        elements: {
          ...admin?.components?.elements,
          beforeDocumentControls: ["/admin/open-form#OpenForm", ...(withdrawable ? ["/admin/fields/unpublished-notice#UnpublishedNotice"] : []), "/admin/editor-controls#SaveState"],
          PublishButton: "/admin/editor-controls#Publish",
          ...(!withdrawable && { UnpublishButton: "/admin/fields/nothing#Nothing" }),
        },
      },
    },
    fields: [...plainLabels(withSections(fields)), ...(withdrawable ? [firstPublishedAt] : [])],
    versions: { drafts: true, max: VERSIONS_KEPT },
    endpoints: [...(endpoints || []), restoreGlobalVersion(config.slug)],
    hooks: {
      ...hooks,
      beforeValidate: [checkRestoredGlobal, ...(hooks?.beforeValidate ?? [])],
      beforeChange: [...(hooks?.beforeChange ?? []), ...(withdrawable ? [rememberFirstPublication] : []), beforeGlobalChange],
      afterChange: [...(hooks?.afterChange ?? []), afterGlobalChange(!withdrawable)],
    },
  };
}
