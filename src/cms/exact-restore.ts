import type { CollectionBeforeValidateHook, CollectionSlug, FlattenedField, GlobalBeforeValidateHook, PayloadRequest } from "payload";
import { rightsConfirmed } from "../content/resources";
import { nobody } from "./access";
import { assetKey, claimAssets, visibleAssets, type AssetReference } from "./assets";
import { refusal } from "./refusal";

/*
 * Restoring a version exactly as it was. Used by every collection and global
 * with versions, through cms/publishing.ts.
 *
 * WHY. A version does not mention fields that were empty when it was saved.
 * Payload then leaves those fields out of the restored record as well, and the
 * database keeps what they have by now: a PDF that was added later would stay
 * public. So everything the version does not mention is emptied by name.
 *
 * WHAT IS NOT RESTORED:
 * - fields that only our own hooks may set (`access.update: nobody`), such as
 *   former addresses, reserved numbers, and what lists count. The hooks set them
 * - an address that has been public, and what belongs to a file itself
 * - what no longer exists: files and entries that were deleted permanently
 *
 * A version is never published against a rule of today. If it may not be public
 * as it is, `restore` in cms/publishing.ts brings it back as a draft and says why.
 */

type Data = Record<string, unknown>;
const isData = (value: unknown): value is Data => typeof value === "object" && value !== null && !Array.isArray(value);
const idOf = (value: unknown) => (isData(value) ? value.id : value) as number | string | null | undefined;

/** Set by Payload, never by an editor. */
const PAYLOAD_FIELDS = new Set(["_status", "createdAt", "deletedAt", "id", "updatedAt"]);
/** An uploaded file never changes, so an old version of its entry says nothing about it. */
const FILE_FIELDS = new Set(["_objectKey", "filename", "filesize", "focalX", "focalY", "height", "mimeType", "prefix", "sizes", "thumbnailURL", "url", "width"]);
const isManaged = (field: FlattenedField) => PAYLOAD_FIELDS.has(field.name) || ("access" in field && field.access?.update === nobody);

export function withEmptyFields(fields: FlattenedField[], version: Data, keep?: Set<string>): Data {
  const whole = { ...version };
  for (const field of fields) {
    if (isManaged(field) || keep?.has(field.name)) continue;
    const value = version[field.name];
    if (field.type === "array") {
      whole[field.name] = Array.isArray(value) ? value.map((row) => (isData(row) ? withEmptyFields(field.flattenedFields, row) : row)) : [];
    } else if (field.type !== "blocks" && "flattenedFields" in field) {
      whole[field.name] = withEmptyFields(field.flattenedFields, isData(value) ? value : {});
    } else {
      whole[field.name] = value ?? (field.type === "blocks" || ("hasMany" in field && field.hasMany) ? [] : null);
    }
  }
  return whole;
}

// ——— What a version refers to ———

type Reference = { collection: string; id: number | string };
type Keep = (reference: Reference) => boolean;

/** An image, or a link to a page of this website, in formatted text. */
function referenceInText(node: Data): Reference | undefined {
  const doc = node.type === "link" && isData(node.fields) && node.fields.linkType === "internal" ? node.fields.doc : node.type === "upload" || node.type === "relationship" ? node : null;
  const id = isData(doc) && typeof doc.relationTo === "string" && idOf(doc.value);
  return id ? { collection: (doc as { relationTo: string }).relationTo, id } : undefined;
}

/** Leaves out images that are not kept. A link becomes ordinary text. */
function textWith(keep: Keep, node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.flatMap((child) => {
      const reference = isData(child) && referenceInText(child);
      if (!reference || keep(reference)) return [textWith(keep, child)];
      return child.type === "link" ? (textWith(keep, child.children ?? []) as unknown[]) : [];
    });
  }
  return isData(node) ? Object.fromEntries(Object.entries(node).map(([key, value]) => [key, textWith(keep, value)])) : node;
}
const isEmptyText = (value: unknown) => isData(value) && isData(value.root) && Array.isArray(value.root.children) && !value.root.children.length;

/** A copy of `data` with only the references that `keep` accepts, read from the field definitions so that none is forgotten. */
function withReferences(fields: FlattenedField[], data: Data, keep: Keep): Data {
  const copy = { ...data };
  for (const field of fields) {
    const value = data[field.name];
    if (value === null || value === undefined || isManaged(field)) continue;
    if (field.type === "upload" || field.type === "relationship") {
      const stays = (item: unknown) => {
        const many = Array.isArray(field.relationTo);
        const collection = many ? (item as { relationTo: string }).relationTo : (field.relationTo as string);
        const id = idOf(many ? (item as Data).value : item);
        return !id || keep({ collection, id });
      };
      copy[field.name] = Array.isArray(value) ? value.filter(stays) : stays(value) ? value : null;
    } else if (field.type === "richText") {
      const text = textWith(keep, value);
      copy[field.name] = isEmptyText(text) ? null : text;
    } else if (field.type === "array" && Array.isArray(value)) {
      copy[field.name] = value.map((row) => (isData(row) ? withReferences(field.flattenedFields, row, keep) : row));
    } else if (field.type === "blocks" && Array.isArray(value)) {
      copy[field.name] = value.map((row) => {
        const block = isData(row) && field.blocks.find(({ slug }) => slug === row.blockType);
        return block ? withReferences(block.flattenedFields, row, keep) : row;
      });
    } else if ("flattenedFields" in field && isData(value)) {
      copy[field.name] = withReferences(field.flattenedFields, value, keep);
    }
  }
  return copy;
}

const isFile = (reference: Reference): reference is AssetReference => reference.collection === "media" || reference.collection === "documents";

/** Which of them exist, by `assetKey`, and which files are in the trash. Files are held until the end of the transaction, so that none is deleted meanwhile. */
async function existing(req: PayloadRequest, references: Reference[]) {
  await claimAssets(req, references.filter(isFile));
  const ids = new Map<string, Set<Reference["id"]>>();
  for (const { collection, id } of references) ids.set(collection, (ids.get(collection) ?? new Set()).add(id));
  const found = new Set<string>();
  let trashed = 0;
  for (const [collection, set] of ids) {
    const { docs } = await req.payload.db.find<{ deletedAt?: string | null; id: string }>({
      collection: collection as CollectionSlug,
      pagination: false,
      req,
      select: { deletedAt: true },
      where: { id: { in: [...set] } },
    });
    for (const { deletedAt, id } of docs) {
      found.add(assetKey({ collection, id }));
      if (deletedAt && isFile({ collection, id })) trashed++;
    }
  }
  return { found, trashed };
}

const count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
function describe(lost: Reference[]) {
  const files = lost.filter(isFile).length;
  const parts = [...count(files, "file", "files"), ...count(lost.length - files, "linked entry", "linked entries")];
  return `${parts.join(" and ")} of that version ${lost.length === 1 ? "has" : "have"} been deleted permanently`;
}

// ——— PDFs that must stay private ———

/**
 * The title of a resource whose PDF was taken back, because the Center may not
 * share it. The PDF can also belong to an announcement or a Summit. Only files
 * that are private now are asked about: the others change nothing for visitors.
 */
async function rightsTakenBack(req: PayloadRequest, fields: FlattenedField[], data: Data, own: { collection?: string; id?: unknown }) {
  const pdfs = visibleAssets(fields, data).filter(({ collection }) => collection === "documents").map(({ id }) => id);
  if (!pdfs.length) return;
  const closed = await req.payload.db.find<{ id: string }>({
    collection: "documents",
    pagination: false,
    req,
    select: { createdAt: true },
    where: { and: [{ id: { in: pdfs } }, { _status: { not_equals: "published" } }] },
  });
  if (!closed.docs.length) return;
  const { docs: versions } = await req.payload.db.findVersions<{ id: string }>({
    collection: "resources",
    pagination: false,
    req,
    select: { parent: true },
    where: { "version.pdf": { in: closed.docs.map(({ id }) => id) } },
  });
  const ids = [...new Set(versions.map(({ parent }) => String(parent)))].filter((id) => own.collection !== "resources" || id !== String(own.id));
  if (!ids.length) return;
  const { docs } = await req.payload.find({
    collection: "resources",
    depth: 0,
    draft: true,
    pagination: false,
    req,
    select: { rights: true, title: true },
    trash: true,
    where: { id: { in: ids } },
  });
  return docs.find(({ rights }) => !rightsConfirmed(rights))?.title;
}

// ——— Hooks ———

/** What `restore` in cms/publishing.ts tells the hooks, and hears from them. */
export type Restoring = { draft: boolean; leftOut?: string[] };
const restoringIn = (req: PayloadRequest) => req.context.restoring as Restoring | undefined;

/** The part that collections and globals share, inside the transaction. */
async function checkVersion(req: PayloadRequest, fields: FlattenedField[], data: Data, publish: boolean, own: { collection?: string; id?: unknown; slug: string }) {
  const mentioned = new Map<string, Reference>();
  withReferences(fields, data, (reference) => Boolean(mentioned.set(assetKey(reference), reference)));
  const { found, trashed } = await existing(req, [...mentioned.values()]);
  const lost = [...mentioned].flatMap(([key, reference]) => (found.has(key) ? [] : [reference]));
  if (publish && lost.length) {
    throw refusal(own.slug, [{ label: "Files and links", message: `${describe(lost)}. Look at what is left, then publish`, path: "_status" }], req);
  }
  if (publish) {
    const resource = await rightsTakenBack(req, fields, data, own);
    if (resource) {
      const message = `A PDF of that version is private, and the resource “${resource}” no longer says that the Center may share it. Check the rights, then publish or remove it`;
      throw refusal(own.slug, [{ label: "PDF", message, path: "_status" }], req);
    }
  }
  const restoring = restoringIn(req);
  if (restoring) {
    restoring.leftOut = [
      ...(lost.length ? [describe(lost)] : []),
      ...(trashed ? [`${count(trashed, "file", "files")[0]} of it ${trashed === 1 ? "is" : "are"} in the trash: bring ${trashed === 1 ? "it" : "them"} back before publishing`] : []),
    ];
  }
  if (!lost.length) return data;
  return withReferences(fields, data, (reference) => found.has(assetKey(reference)));
}

/** For a collection. Runs before its other hooks, so that they judge the version and not a mixture. */
export const restoreExactly: CollectionBeforeValidateHook = async ({ collection, context, data, originalDoc, req }) => {
  if (!context.isRestoringVersion || !data) return data;
  const draft = Boolean(restoringIn(req)?.draft);
  const publish = !draft && data._status === "published";
  const { flattenedFields: fields, slug, upload } = collection;
  if (upload && publish) {
    // A file is public only together with what uses it. Restoring its description must not open it.
    const record = await req.payload.db.findOne<{ _status?: string; id: string }>({ collection: slug, req, where: { id: { equals: originalDoc.id } } });
    if (record?._status !== "published") {
      throw refusal(slug, [{ label: "File", message: "It is private now, and becomes public with the content that uses it", path: "_status" }], req);
    }
  }
  const whole = withEmptyFields(fields, data, upload ? FILE_FIELDS : undefined);
  return {
    ...(await checkVersion(req, fields, whole, publish, { collection: slug, id: originalDoc?.id, slug })),
    // Payload decides this only after the hooks, which would take the draft for a publication.
    ...(draft && { _status: "draft" }),
    // An address that has been public stays, also if the version is older than that.
    ...(originalDoc?.firstPublishedAt && originalDoc.slug && { slug: originalDoc.slug }),
  };
};

/** For a global, whose version `restore` saves like an ordinary change. Its empty fields are filled in there: Payload completes it before this hook. */
export const checkRestoredGlobal: GlobalBeforeValidateHook = async ({ data, global, req }) => {
  const restoring = restoringIn(req);
  if (!restoring || !data) return data;
  return checkVersion(req, global.flattenedFields, data, !restoring.draft, { slug: global.slug });
};
