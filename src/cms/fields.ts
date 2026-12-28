import type { Field, FieldHook, TextareaField, TextField } from "payload";
import { videoAddress, videoId, watchAddress } from "../content/video";
import { formatTime, parseTime } from "../lib/event-times";
import { nobody, signedInField } from "./access";
import { sourceAddress } from "./validate";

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

type Extra = { defaultValue?: string; description?: string; label?: string; required?: boolean; width?: string };
const options = (name: string, maxLength: number, { description, width, ...rest }: Extra) => ({
  name,
  maxLength,
  hooks: { beforeValidate: [tidy] },
  ...rest,
  admin: { description, width },
});
/** One line of text. */
export const line = (name: string, maxLength: number, extra: Extra = {}) =>
  ({ type: "text", ...options(name, maxLength, extra) }) as TextField;
/** One paragraph. */
export const paragraph = (name: string, maxLength: number, extra: Extra = {}) =>
  ({ type: "textarea", ...options(name, maxLength, extra) }) as TextareaField;

const tidyParagraphs: FieldHook = ({ value }) =>
  typeof value === "string"
    ? value
        .split("\n")
        .map((text) => text.replace(/\s+/g, " ").trim())
        .join("\n")
        .replace(/\n{2,}/g, "\n\n")
        .trim()
    : value;
/** Several paragraphs, each on a line of its own. */
export const paragraphs = (name: string, maxLength: number, extra: Extra = {}) =>
  ({ ...paragraph(name, maxLength, extra), hooks: { beforeValidate: [tidyParagraphs] } }) as TextareaField;

/** "3pm" and "15:00" are both saved as "3:00 PM". */
const tidyTime: FieldHook = ({ value }) => {
  const minutes = parseTime(value);
  return minutes === undefined ? (typeof value === "string" ? value.trim() : value) : formatTime(minutes);
};
/** A time of day in Dhaka. `check` gets the minutes after midnight, the entry and the row that the field is in. */
export const timeField = (
  name: string,
  { check, description, label, width = "50%" }: { check?: (minutes: number, data: unknown, row: unknown) => string | true; description: string; label: string; width?: string },
): TextField => ({
  name,
  label,
  type: "text",
  hooks: { beforeValidate: [tidyTime] },
  validate: (value: Value, { data, siblingData }: { data: unknown; siblingData: unknown }) => {
    if (!value?.trim()) return true;
    const minutes = parseTime(value);
    return minutes === undefined ? "Write the time with AM or PM, for example 3:30 PM" : (check?.(minutes, data, siblingData) ?? true);
  },
  admin: { width, placeholder: "3:30 PM", description },
});

/** Names the rows of a list after their own text. */
export const rowLabel = (noun: string) => ({
  components: { RowLabel: { path: "/admin/fields/row-title#RowTitle", clientProps: { noun } } },
});

/** Which part of a photograph shows in a portrait frame. Goes next to a field called "photo". See lib/portrait.ts. */
export const portraitFraming = (noun: string): Field[] => [
  { name: "framing", type: "ui", admin: { components: { Field: { path: "/admin/fields/portrait-framing#PortraitFraming", clientProps: { noun } } } } },
  { name: "frameX", label: "Portrait framing, left to right (%)", type: "number", min: 0, max: 100, admin: { hidden: true } },
  { name: "frameY", label: "Portrait framing, top to bottom (%)", type: "number", min: 0, max: 100, admin: { hidden: true } },
];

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

/** The title and the address of an item that is named after its number or month. Set by cms/issue-address.ts and by nothing else. */
export const nameFields: Field[] = [
  { name: "title", type: "text" },
  { name: "slug", type: "text", unique: true, index: true },
  // Addresses it had before its number was corrected. They lead to the present one.
  { name: "formerSlugs", type: "text", hasMany: true, index: true },
].map((field) => ({ ...field, access: { create: nobody, update: nobody }, admin: { hidden: true } }) as Field);

/** What an item has that no other may have. Goes with `onlyOnce` in cms/issue-address.ts, and the database makes sure of it. */
export const takenField: Field = {
  name: "taken",
  type: "text",
  hasMany: true,
  unique: true,
  index: true,
  access: { create: nobody, read: nobody, update: nobody },
  admin: { hidden: true },
};

type Value = string | null | undefined;

/** The numbered sources of a text, which its citations refer to. */
export const referencesField = (description: string, label = "References and sources"): Field => ({
  name: "references",
  label,
  type: "array",
  labels: { singular: "Reference", plural: "References" },
  maxRows: 200,
  admin: {
    initCollapsed: true,
    components: { RowLabel: "/admin/fields/blog-fields#ReferenceTitle" },
    description,
  },
  fields: [
    {
      ...paragraph("text", 600, { label: "Source", description: "In the citation style of the article. Can be empty if only a link is known." }),
      validate: (value: Value, { siblingData }: { siblingData: { url?: Value } }) =>
        (value?.length ?? 0) > 600 ? "Up to 600 characters" : Boolean(value?.trim() || siblingData.url?.trim()) || "Enter the source, or at least its link",
    } as TextareaField,
    {
      ...line("url", 1000, { label: "Link" }),
      validate: (value: Value) => ((value?.length ?? 0) > 1000 ? "This address is too long. Up to 1,000 characters" : sourceAddress(value)),
      admin: { description: "Optional.", placeholder: "https://" },
    } as TextField,
  ],
});

/** Why a record that is marked as incomplete is refused. */
export const INCOMPLETE = "Marked as incomplete, so it cannot be published";

/** Marks a record of which something is lost. It then stays a private draft. */
export const incompleteFields = (noun: string, description: string, placeholder: string): Field[] => [
  {
    name: "incomplete",
    label: `Incomplete ${noun}`,
    type: "checkbox",
    defaultValue: false,
    index: true,
    validate: (value: unknown) => !value || INCOMPLETE,
    admin: { position: "sidebar", components: { Cell: "/admin/fields/blog-cells#CompletenessCell" }, description },
  },
  {
    ...paragraph("missing", 500, { label: "What is missing" }),
    access: { read: signedInField },
    admin: {
      position: "sidebar",
      condition: (data) => Boolean(data?.incomplete),
      description: "Only visible here, never on the website.",
      placeholder,
    },
  } as TextareaField,
];

/** One YouTube video. Every form of its address is saved as the same one, without what YouTube adds to follow visitors. */
export const videoField = (description: string): Field => ({
  name: "video",
  label: "YouTube video",
  type: "text",
  hooks: {
    beforeValidate: [
      ({ value }) => {
        const id = videoId(value);
        return id ? watchAddress(id) : typeof value === "string" ? value.trim() : value;
      },
    ],
  },
  validate: (value: Value) => videoAddress(value),
  admin: { description, placeholder: "https://www.youtube.com/watch?v=…", components: { afterInput: ["/admin/fields/video-preview#VideoPreview"] } },
});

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

/** What a page that is not in a list falls back to: its fixed title, and the names of its own fields. */
type SinglePage = { title: string; summary: { field: string; label: string }; image: string };

/** The "Search & sharing" tab. */
export const seoFields = ({ image, noun, section, single }: Pick<PageKind, "noun" | "section"> & { image?: string; single?: SinglePage }): Field => ({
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
        description: single ? `Leave empty to use “${single.title}”.` : `Leave empty to use the ${noun}’s title.`,
        components: characterCount("seo.title", 60),
      },
    },
    {
      name: "description",
      label: "Search description",
      type: "textarea",
      maxLength: 200,
      admin: {
        description: `Leave empty to use the ${single?.summary.label ?? "summary"}.`,
        components: characterCount("seo.description", 160),
      },
    },
    {
      name: "image",
      label: "Sharing image",
      type: "upload",
      relationTo: "media",
      admin: {
        description: `Shown when the page is shared on social media. Leave empty to use the ${single?.image ?? image ?? "featured image"}. 1200 × 630 pixels is ideal.`,
      },
    },
    {
      name: "preview",
      type: "ui",
      admin: { components: { Field: { path: "/admin/fields/search-preview#SearchPreview", clientProps: { section, title: single?.title, summary: single?.summary.field } } } },
    },
  ],
});
