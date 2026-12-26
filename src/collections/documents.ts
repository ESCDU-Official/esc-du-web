import { signedInField } from "../cms/access";
import { openDocument } from "../cms/documents-storage";
import { libraryFiles } from "../cms/library-files";

export const Documents = libraryFiles({
  slug: "documents",
  labels: { singular: "PDF", plural: "Documents" },
  admin: {
    group: "Library",
    description: "PDF files for the website, up to 50 MB. A new PDF goes public when you publish the content that uses it.",
    useAsTitle: "title",
    defaultColumns: ["title", "filename", "filesize", "_status", "updatedAt"],
    listSearchableFields: ["title", "filename"],
  },
  mimeTypes: ["application/pdf"],
  upload: { handlers: [openDocument] },
  hooks: {
    beforeValidate: [
      // Start with the name the file had, which is often in Bangla. It can be changed before publishing.
      ({ data, operation, req }) => {
        const { originalName } = (req.context.newUpload ?? {}) as { originalName?: string };
        if (operation !== "create" || !data || data.title?.trim() || !originalName) return data;
        return { ...data, title: originalName.replace(/\.pdf$/i, "").slice(0, 160) };
      },
    ],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      maxLength: 160,
      admin: { description: "Visitors see this, also when they save the PDF. Leave empty to start with the name of your file." },
    },
    {
      name: "internalNotes",
      label: "Internal notes",
      type: "textarea",
      access: { read: signedInField },
      admin: { description: "Only visible here, never on the website." },
    },
  ],
});
