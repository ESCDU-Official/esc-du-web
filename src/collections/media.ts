import path from "path";
import { fileURLToPath } from "url";
import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
  type PayloadRequest,
} from "payload";
import { nobody, publicReadsPublished, signedIn, signedInField } from "../cms/access";
import { findAssetUses } from "../cms/assets";
import { publishable, wasLive } from "../cms/publishing";
import { toSlug } from "../cms/slug-text";
import { STORAGE, uploadsAllowed } from "../cms/uploads";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const protectFiles: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === "create") {
    if (!uploadsAllowed()) {
      throw new APIError("Uploads are switched off here until permanent image storage is connected.", 403, null, true);
    }
    if (req.file) {
      // A random ending keeps every file, and its address, unique for good.
      const { ext, name } = path.parse(req.file.name);
      req.file.name = `${toSlug(name) || "image"}-${crypto.randomUUID().slice(0, 8)}${ext.toLowerCase()}`;
    }
  } else if (operation === "update" && (req.file || req.query?.uploadEdits)) {
    throw new APIError(
      "An uploaded file cannot be replaced. Upload the new image separately, then choose it in your content.",
      400,
      null,
      true,
    );
  }
  return args;
};

async function refuseIfUsed(req: PayloadRequest, id: number | string, action: string) {
  const uses = await findAssetUses(req, "media", id);
  if (!uses.length) return;
  const places = uses.map((use) => `${use.label}: ${use.title}`).join("; ");
  throw new APIError(`This image cannot be ${action} because it is used in ${places}.`, 409, null, true);
}

const keepUsedOutOfTrash: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation === "update" && data.deletedAt && !originalDoc.deletedAt) {
    await refuseIfUsed(req, originalDoc.id, "moved to the trash");
  }
  return data;
};

const keepUsedPublished: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (!wasLive(req, { collection: "media", id: doc.id })) return doc;
  const record = await req.payload.db.findOne<{ id: string; _status?: string }>({
    collection: "media",
    req,
    where: { id: { equals: doc.id } },
  });
  if (record?._status !== "published") await refuseIfUsed(req, doc.id, "unpublished");
  return doc;
};

const keepUsedFiles: CollectionBeforeDeleteHook = ({ id, req }) => refuseIfUsed(req, id, "deleted");

export const Media = publishable({
  slug: "media",
  labels: { singular: "Image", plural: "Media" },
  admin: {
    group: "Library",
    description: "Images for the website. A new image goes public when you publish the content that uses it.",
    useAsTitle: "filename",
    defaultColumns: ["filename", "alt", "category", "_status", "updatedAt"],
    listSearchableFields: ["filename", "alt", "credit"],
  },
  access: {
    create: (args) => uploadsAllowed() && signedIn(args),
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  upload: {
    staticDir: path.join(root, "media-uploads"),
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    // The file itself never changes after upload; only its description does.
    crop: false,
    focalPoint: false,
    hideRemoveFile: true,
    pasteURL: false,
    displayPreview: true,
  },
  hooks: {
    beforeOperation: [protectFiles],
    beforeChange: [
      keepUsedOutOfTrash,
      ({ data, operation, originalDoc }) => ({
        ...data,
        storage: operation === "create" ? STORAGE : originalDoc.storage,
      }),
    ],
    afterChange: [keepUsedPublished],
    beforeDelete: [keepUsedFiles],
  },
  fields: [
    {
      name: "alt",
      label: "Alt text",
      type: "text",
      required: true,
      maxLength: 200,
      admin: {
        description:
          "Describe the image for people who cannot see it, for example “Students at a panel discussion”. Needed before the image can be public.",
        components: {
          afterInput: [{ path: "/admin/fields/character-count#CharacterCount", clientProps: { path: "alt", ideal: 125 } }],
        },
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "credit",
          type: "text",
          maxLength: 120,
          admin: { width: "50%", description: "Photographer or source, shown with the image." },
        },
        {
          name: "category",
          type: "select",
          options: [
            { label: "Event", value: "event" },
            { label: "People", value: "people" },
            { label: "Publication", value: "publication" },
            { label: "Poster or graphic", value: "graphic" },
            { label: "Other", value: "other" },
          ],
          admin: { width: "50%", description: "Helps you filter the library." },
        },
      ],
    },
    {
      name: "internalNotes",
      label: "Internal notes",
      type: "textarea",
      access: { read: signedInField },
      admin: { description: "Only visible here, never on the website." },
    },
    { name: "uses", type: "ui", admin: { components: { Field: "/admin/fields/image-uses#ImageUses" } } },
    // Which service holds the file, so older images can be found when Cloudinary takes over.
    { name: "storage", type: "text", access: { create: nobody, update: nobody }, admin: { hidden: true } },
  ],
});
