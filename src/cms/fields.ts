import type { Field, FieldHook } from "payload";

/** Shows day pickers only. Payload stores such days at noon UTC, which is the same day in Dhaka. */
export const calendar = { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" } as const;

/** Counts the characters under a text field, against the length that reads or fits best. */
export const characterCount = (path: string, ideal: number) => ({
  afterInput: [{ path: "/admin/fields/character-count#CharacterCount", clientProps: { path, ideal } }],
});

/** Only spaces count as empty, and pasted line breaks become spaces. */
export const tidy: FieldHook = ({ value }) => {
  const clean = (text: unknown) => (typeof text === "string" ? text.replace(/\s+/g, " ").trim() : text);
  return Array.isArray(value) ? value.map(clean) : clean(value);
};

export const languageField: Field = {
  name: "language",
  type: "select",
  required: true,
  defaultValue: "en",
  options: [
    { label: "English", value: "en" },
    { label: "Bangla", value: "bn" },
  ],
  admin: { width: "50%", description: "The main language of the text. It selects the right lettering." },
};

export const attachmentsField: Field = {
  name: "attachments",
  label: "PDF documents",
  type: "upload",
  relationTo: "documents",
  hasMany: true,
  maxRows: 10,
  admin: { description: "Optional. Listed under the text for visitors to open." },
};

/** What kind of page an item has: "event" lives at /events/…, named after its `dateField` when the title gives no address. */
export type PageKind = { noun: string; section: string; dateField: string };

/** The page address. Goes with the `manageSlug` hook. */
export const slugField = (page: PageKind): Field => ({
  name: "slug",
  label: "Page address",
  type: "text",
  required: true,
  unique: true,
  index: true,
  admin: { position: "sidebar", components: { Field: { path: "/admin/fields/slug#SlugField", clientProps: { page } } } },
});

/** The "Search & sharing" tab. */
export const seoFields = ({ noun, section }: PageKind): Field => ({
  name: "seo",
  label: false,
  type: "group",
  admin: { hideGutter: true },
  fields: [
    {
      name: "title",
      label: "Search title",
      type: "text",
      maxLength: 90,
      admin: {
        description: `Leave empty to use the ${noun}’s title.`,
        components: characterCount("seo.title", 60),
      },
    },
    {
      name: "description",
      label: "Search description",
      type: "textarea",
      maxLength: 200,
      admin: {
        description: "Leave empty to use the summary.",
        components: characterCount("seo.description", 160),
      },
    },
    {
      name: "image",
      label: "Sharing image",
      type: "upload",
      relationTo: "media",
      admin: {
        description: "Shown when the page is shared on social media. Leave empty to use the featured image. 1200 × 630 pixels is ideal.",
      },
    },
    {
      name: "preview",
      type: "ui",
      admin: { components: { Field: { path: "/admin/fields/search-preview#SearchPreview", clientProps: { section } } } },
    },
  ],
});
