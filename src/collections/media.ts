import { signedInField } from "../cms/access";
import { thumbnailAddress } from "../cms/cloudinary";
import { libraryFiles } from "../cms/library-files";

export const Media = libraryFiles({
  slug: "media",
  labels: { singular: "Image", plural: "Media" },
  admin: {
    group: "Library",
    description: "Images for the website, up to 10 MB. A new image goes public when you publish the content that uses it.",
    useAsTitle: "filename",
    defaultColumns: ["filename", "alt", "category", "_status", "updatedAt"],
    listSearchableFields: ["filename", "alt", "credit"],
  },
  mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  upload: {
    displayPreview: true,
    // A small copy for the admin lists, so they do not load full-size photographs.
    adminThumbnail: ({ doc }) => (doc._objectKey ? thumbnailAddress(doc.filename) : null),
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
  ],
});
