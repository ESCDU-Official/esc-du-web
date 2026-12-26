import { cloudStoragePlugin } from "@payloadcms/plugin-cloud-storage";
import { initClientUploads } from "@payloadcms/plugin-cloud-storage/utilities";
import { s3Storage } from "@payloadcms/storage-s3";
import { APIError, type CollectionAfterDeleteHook, type CollectionAfterErrorHook, type Config, type Plugin } from "payload";
import { after } from "next/server";
import { afterCommit } from "./after-commit";
import { cloudinaryAdapter, signImageUpload } from "./cloudinary";
import { keepOriginalName, safeFileName } from "./file-name";
import { PDF_LINK_SECONDS, s3Config } from "./documents-storage";
import { cloudStorage, cloudStorageIncomplete, documentsEnv, isUploadSlug, LARGEST_UPLOAD, mimeTypesOf, tooLarge, uploadRules, type UploadSlug } from "./uploads";

const SETTLE_MS = 5000;
const S3_SIGN_PATH = "/storage-s3-generate-signed-url";

const images: Plugin = (config) => {
  const adapter = cloudStorage ? cloudinaryAdapter : null;
  initClientUploads({
    clientHandler: "/admin/cloudinary-upload#CloudinaryUploadHandler",
    collections: { media: true },
    config,
    enabled: cloudStorage,
    serverHandler: signImageUpload,
    serverHandlerPath: "/cloudinary-sign-upload",
  });
  return cloudStoragePlugin({
    alwaysInsertFields: true,
    enabled: cloudStorage,
    collections: { media: { adapter } },
  })(config);
};

const documents: Plugin = s3Storage({
  alwaysInsertFields: true,
  enabled: cloudStorage,
  bucket: documentsEnv.bucket,
  clientUploads: true,
  collections: { documents: { signedDownloads: { expiresIn: PDF_LINK_SECONDS } } },
  config: s3Config,
});

/** Checks type and size, and chooses the stored name, before the official adapter signs a PDF upload. */
const strictSigning: Plugin = (config) => ({
  ...config,
  endpoints: config.endpoints?.map((endpoint) =>
    endpoint.path !== S3_SIGN_PATH
      ? endpoint
      : {
          ...endpoint,
          handler: async (req) => {
            const body = (await req.json?.()) ?? {};
            const { collectionSlug, filename, filesize, mimeType } = body;
            if (!req.user) throw new APIError("Please sign in.", 401, null, true);
            if (!isUploadSlug(collectionSlug) || uploadRules[collectionSlug].storage !== "supabase") {
              throw new APIError("Documents cannot be uploaded here.", 400, null, true);
            }
            const allowed = mimeTypesOf(req.payload.collections[collectionSlug].config);
            if (!allowed.includes(mimeType) || !/\.pdf$/i.test(String(filename))) {
              throw new APIError("Please choose a PDF file.", 400, null, true);
            }
            if (filesize > uploadRules[collectionSlug].limit) throw new APIError(tooLarge(collectionSlug), 400, null, true);
            const checked = { ...body, docPrefix: "", filename: safeFileName(collectionSlug, filename) };
            const signed = await (await endpoint.handler(Object.assign(req, { json: async () => checked }))).json();
            const clientUploadContext = keepOriginalName(req, collectionSlug, signed.clientUploadContext, filename);
            return Response.json({ ...signed, clientUploadContext });
          },
        },
  ),
});

/**
 * The storage plugins delete a file before the database commits, so a failed
 * delete would leave content without its file. Here the file goes last. They
 * also keep the file of an upload that was never saved; that is removed here.
 */
const safeCleanup: Plugin = (config) => ({
  ...config,
  collections: config.collections?.map((collection) => {
    if (!cloudStorage || !isUploadSlug(collection.slug)) return collection;
    const removeFile = collection.hooks?.afterDelete?.at(-1);
    if (!removeFile) throw new Error(`The storage plugin added no delete hook to "${collection.slug}".`);

    const removeAfterCommit: CollectionAfterDeleteHook = async (args) => {
      await afterCommit(args.req, `delete ${args.doc.filename}`, async () => void (await removeFile(args)));
    };
    const removeUnsaved: CollectionAfterErrorHook = async ({ req }) => {
      const upload = req.context.newUpload as { _objectKey: string; filename: string } | undefined;
      if (!upload) return;
      delete req.context.newUpload;
      after(async () => {
        // The same upload may just have been saved by a repeated request, so wait for that one and then ask the database.
        await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
        const { totalDocs } = await req.payload.count({
          collection: collection.slug as UploadSlug,
          trash: true,
          where: { _objectKey: { equals: upload._objectKey } },
        });
        if (totalDocs) return;
        await removeFile({ collection, context: {}, doc: upload, id: "unsaved", req } as unknown as Parameters<CollectionAfterDeleteHook>[0]);
      });
    };
    return {
      ...collection,
      hooks: {
        ...collection.hooks,
        afterDelete: [...collection.hooks!.afterDelete!.slice(0, -1), removeAfterCommit],
        afterError: [...(collection.hooks?.afterError ?? []), removeUnsaved],
      },
    } as NonNullable<Config["collections"]>[number];
  }),
});

const reportMissingSettings: Plugin = (config) => ({
  ...config,
  onInit: async (payload) => {
    await config.onInit?.(payload);
    if (cloudStorageIncomplete) {
      payload.logger.warn("Permanent storage is off, because some CLOUDINARY_ or DOCUMENTS_S3_ settings are missing. See .env.example.");
    }
  },
});

export const storagePlugins: Plugin[] = [images, documents, strictSigning, safeCleanup, reportMissingSettings];

export const uploadLimits = {
  limits: { fileSize: LARGEST_UPLOAD },
  abortOnLimit: true,
  responseOnLimit: "Images can be up to 10 MB and PDFs up to 50 MB.",
};
