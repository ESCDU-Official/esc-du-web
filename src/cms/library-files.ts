import path from "path";
import { stat } from "fs/promises";
import { fileURLToPath } from "url";
import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionAfterDeleteHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type Field,
  type PayloadRequest,
  type UploadConfig,
} from "payload";
import { nobody, publicReadsPublished, signedIn } from "./access";
import { assetClaimField, assetKey, findAssetUses } from "./assets";
import { displayName, safeFileName } from "./file-name";
import { forgetCopies } from "./photo-copies";
import { isCheckedUnused, liveBefore, publishable, wasLive } from "./publishing";
import { cloudStorage, tooLarge, uploadRules, uploadsAllowed, type UploadSlug } from "./uploads";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** What images and PDFs share: files that never change, and that cannot be removed while in use. */
export function libraryFiles(
  config: Omit<CollectionConfig, "access" | "slug" | "upload"> & { slug: UploadSlug; mimeTypes: string[]; upload?: Partial<UploadConfig> },
): CollectionConfig {
  const { fields, hooks, mimeTypes, slug, upload, ...rest } = config;
  const { limit, noun, storage } = uploadRules[slug];

  const protectFiles: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
    if (operation === "update" && (req.file || req.query?.uploadEdits)) {
      noteUpload(req);
      throw new APIError(
        `An uploaded file cannot be replaced. Upload the new ${noun} separately, then choose it in your content.`,
        400,
        null,
        true,
      );
    }
    if (operation !== "create") return args;
    if (!uploadsAllowed(slug)) {
      throw new APIError("Uploads are switched off here until permanent storage is connected.", 403, null, true);
    }
    const { file } = req;
    if (!file) return args;
    if (noteUpload(req)) {
      const _objectKey = (req.context.newUpload as NewUpload)._objectKey;
      const { totalDocs } = await req.payload.count({ collection: slug, trash: true, where: { _objectKey: { equals: _objectKey } } });
      if (totalDocs) throw alreadySaved();
      // The browser reported the size; measure the file that really arrived.
      if (file.tempFilePath) file.size = (await stat(file.tempFilePath)).size;
    } else {
      const originalName = displayName(file.name);
      const _objectKey = crypto.randomUUID();
      file.name = safeFileName(slug, file.name);
      req.context.newUpload = { _objectKey, filename: file.name, originalName } satisfies NewUpload;
      if (cloudStorage) {
        args = { ...args, data: { ...("data" in args ? args.data : {}), _objectKey } } as typeof args;
      }
    }
    if (file.size > limit) throw new APIError(tooLarge(slug), 400, null, true);
    return args;
  };

  async function refuseIfUsed(req: PayloadRequest, id: number | string, action: string, liveOnly = false) {
    const asset = { collection: slug, id };
    const uses = (await findAssetUses(req, [asset])).get(assetKey(asset))?.filter((use) => use.live || !liveOnly);
    if (!uses?.length) return;
    const places = uses.map((use) => `${use.label}: ${use.title}`).join("; ");
    throw new APIError(`This ${noun} cannot be ${action} because it is used in ${places}.`, 409, null, true);
  }

  const keepUsedOutOfTrash: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
    if (operation === "update" && data.deletedAt && !originalDoc.deletedAt) {
      await refuseIfUsed(req, originalDoc.id, "moved to the trash");
    }
    return data;
  };

  const alreadySaved = () => new APIError(`This ${noun} has already been saved. Please check the library.`, 409, null, true);

  const rememberUpload: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
    if (operation !== "create") return { ...data, storage: originalDoc.storage, originalName: originalDoc.originalName };
    const upload = req.context.newUpload as NewUpload | undefined;
    // Payload renames a file whose name was taken a moment ago. Names are random, so this is the same upload saved
    // twice. If both arrive at exactly the same time, the database's unique index on file names refuses one.
    if (upload && data.filename !== upload.filename) throw alreadySaved();
    return { ...data, storage: cloudStorage ? storage : "local", originalName: upload?.originalName };
  };

  const keepUsedPublished: CollectionAfterChangeHook = async ({ doc, req }) => {
    const asset = { collection: slug, id: doc.id };
    if (!wasLive(req, asset) || isCheckedUnused(req, asset)) return doc;
    const record = await req.payload.db.findOne<{ id: string; _status?: string }>({
      collection: slug,
      req,
      where: { id: { equals: doc.id } },
    });
    // A draft may keep using it: publishing that draft makes the file public again.
    if (record?._status !== "published") await refuseIfUsed(req, doc.id, "unpublished", true);
    return doc;
  };

  // Not for a draft saved beside the public photograph, which stays as it is. That only makes one more copy.
  const forgetOldCopies: CollectionAfterChangeHook = async ({ doc, req }) => {
    await forgetCopies(req, liveBefore(req, { collection: slug, id: doc.id }));
    return doc;
  };
  const forgetDeleted: CollectionAfterDeleteHook = ({ doc, req }) => forgetCopies(req, doc);

  const keepUsedFiles: CollectionBeforeDeleteHook = ({ id, req }) => refuseIfUsed(req, id, "deleted");

  const sharedFields: Field[] = [
    {
      name: "originalName",
      label: "Original file name",
      type: "text",
      access: { create: nobody, update: nobody },
      admin: {
        readOnly: true,
        condition: (data) => Boolean(data.originalName),
        description: "The name on your computer. The stored name uses only a–z, so that every service accepts it.",
      },
    },
    { name: "uses", type: "ui", admin: { components: { Field: "/admin/fields/image-uses#ImageUses" } } },
    // Which service holds the file. Files from before permanent storage say "local".
    assetClaimField,
    { name: "storage", type: "text", access: { create: nobody, update: nobody }, admin: { hidden: true } },
  ];

  return publishable({
    ...rest,
    slug,
    access: {
      create: (args) => uploadsAllowed(slug) && signedIn(args),
      delete: signedIn,
      read: publicReadsPublished,
      readVersions: signedIn,
      update: signedIn,
    },
    disableBulkDelete: true,
    disableDuplicate: true,
    trash: true,
    upload: {
      staticDir: path.join(root, `${slug}-uploads`),
      mimeTypes,
      // The file itself never changes after upload; only its description does.
      crop: false,
      focalPoint: false,
      hideRemoveFile: true,
      pasteURL: false,
      ...upload,
    },
    hooks: {
      ...hooks,
      beforeOperation: [protectFiles],
      beforeChange: [keepUsedOutOfTrash, rememberUpload],
      afterChange: [keepUsedPublished, ...(slug === "media" ? [forgetOldCopies] : [])],
      ...(slug === "media" && { afterDelete: [forgetDeleted] }),
      beforeDelete: [keepUsedFiles],
    },
    fields: [...fields, ...sharedFields],
  });
}

type NewUpload = { _objectKey: string; filename: string; originalName?: string };

/** Remembers a file the browser has already stored, so that it can be removed if saving fails. */
function noteUpload(req: PayloadRequest) {
  const context = (req.file as { clientUploadContext?: Partial<NewUpload> } | undefined)?.clientUploadContext;
  if (!context?._objectKey) return false;
  const { _objectKey, originalName } = context;
  req.context.newUpload = { _objectKey, filename: req.file!.name, originalName } satisfies NewUpload;
  return true;
}
