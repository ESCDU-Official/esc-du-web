import type { Field } from "payload";
import { upload as uploadRule } from "payload/shared";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { assetClaimField } from "../cms/assets";
import { articleEditor } from "../cms/editor";
import { characterCount, seoFields, tidy } from "../cms/fields";
import { explainConflict, manageIssue } from "../cms/issue-address";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { readingAddress } from "../cms/validate";
import { contentLanguages, months, publicationSeries } from "../content/publications";
import type { Publication } from "../payload-types";

const page = { noun: "volume", section: "publications", dateField: "year" };

type Context = { data: unknown };
const OLDER = "If it is lost, tick “Older issue with incomplete records”.";
/** Needed for new issues. Like every check, it applies when an issue is published; drafts may be unfinished. */
const neededFor = (data: unknown, value: unknown, message: string) =>
  Boolean(value) || Boolean((data as Publication).historical) || `${message} ${OLDER}`;
/** Payload's own check that the chosen file exists, and then ours. */
const needsFile = (message: string) =>
  (async (value: unknown, options: Context) => {
    const known = await uploadRule(value as never, options as never);
    return known === true ? neededFor(options.data, value, message) : known;
  }) as never;

const issue: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "series",
        type: "select",
        required: true,
        index: true,
        options: Object.entries(publicationSeries).map(([value, { kind, short }]) => ({ label: `${short} (${kind.toLowerCase()})`, value })),
        admin: { width: "50%" },
      },
      {
        name: "volume",
        label: "Volume number",
        type: "number",
        required: true,
        index: true,
        validate: (value: unknown) =>
          value === null || value === undefined
            ? "Enter the volume number"
            : (Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 999) || "Enter a whole number, such as 7",
        admin: { width: "50%", description: "Each volume has one entry. It is also the last part of the page address." },
      },
    ],
  },
  {
    name: "historical",
    label: "Older issue with incomplete records",
    type: "checkbox",
    defaultValue: false,
    admin: {
      description:
        "Only for past issues. It can then be published with just its series and volume. The website leaves out what is not known and marks the page as an archive record.",
    },
  },
  {
    name: "theme",
    type: "text",
    maxLength: 160,
    hooks: { beforeValidate: [tidy] },
    admin: { description: "Optional, as printed on the cover. In English or Bangla.", placeholder: "Defining the Decade Ahead" },
  },
  {
    type: "row",
    fields: [
      {
        name: "year",
        label: "Year of publication",
        type: "number",
        validate: (value: unknown, { data }: Context) => {
          if (value === null || value === undefined) return Boolean((data as Publication).historical) || "Enter the year";
          return (Number.isInteger(value) && Number(value) >= 1973 && Number(value) <= 2100) || "Enter a year such as 2025";
        },
        admin: { width: "50%", description: "Never guess. Leave it empty for an older issue if it is not known." },
      },
      {
        name: "month",
        type: "select",
        options: months.map((label, i) => ({ label, value: String(i + 1) })),
        validate: (value: unknown, { data }: Context) => !value ? true : !months[Number(value) - 1] ? "Choose a month from the list" : Boolean((data as Publication).year) || "Enter the year as well",
        admin: { width: "50%", description: "Optional." },
      },
    ],
  },
  {
    name: "language",
    label: "Language of the articles",
    type: "select",
    options: Object.entries(contentLanguages).map(([value, label]) => ({ label, value })),
    admin: { description: "Optional. Shown on the issue’s page." },
  },
  {
    name: "cover",
    label: "Cover",
    type: "upload",
    relationTo: "media",
    validate: needsFile("Add the cover."),
    admin: { description: "The front cover as an upright image. The website never crops it. Without one, it draws a plain cover with the volume number." },
  },
  {
    name: "summary",
    type: "textarea",
    maxLength: 300,
    validate: (value: string | null | undefined, { data }: Context) =>
      (value?.length ?? 0) > 300 ? "Up to 300 characters" : neededFor(data, value?.trim(), "Add a short summary."),
    admin: {
      description: "One or two sentences about this issue, also used by search engines.",
      components: characterCount("summary", 160),
    },
  },
  {
    name: "description",
    label: "About this issue",
    type: "richText",
    editor: articleEditor,
    admin: { description: "Optional. For example an editors’ note." },
  },
];

const line = (name: string, label: string, maxLength: number, extra: { description?: string; placeholder?: string; required?: boolean; width?: string }): Field => {
  const { required, ...admin } = extra;
  return { name, label, type: "text", maxLength, required, hooks: { beforeValidate: [tidy] }, admin };
};

const articles: Field = {
  name: "articles",
  type: "array",
  label: "Articles",
  labels: { singular: "Article", plural: "Articles" },
  maxRows: 100,
  admin: {
    initCollapsed: true,
    components: { RowLabel: "/admin/fields/publication-rows#ArticleTitle" },
    description: "Optional, in the order of the issue. Drag an article by the handle on the left to move it. The first three of the latest issue appear on the homepage.",
  },
  fields: [
    line("title", "Article title", 250, { required: true, description: "As printed, in English or Bangla." }),
    {
      type: "row",
      fields: [
        line("authors", "Authors", 300, { description: "As printed. Put a comma between two names.", width: "75%" }),
        line("pages", "Pages", 20, { description: "Optional.", placeholder: "12–25", width: "25%" }),
      ],
    },
  ],
};

const reading: Field[] = [
  {
    name: "pdf",
    label: "PDF",
    type: "upload",
    relationTo: "documents",
    admin: {
      description: "Optional if there is a reading link. Stored by the Center and opened directly in the visitor’s browser.",
      components: { afterInput: ["/admin/fields/publication-pdf#PdfSize"] },
    },
  },
  {
    name: "readingLink",
    label: "Reading link",
    type: "text",
    hooks: { beforeValidate: [tidy] },
    validate: (value: string | null | undefined, { data }: Context) => {
      const valid = readingAddress(value);
      if (valid !== true) return valid;
      return neededFor(data, value?.trim() || (data as Publication).pdf, "Add a PDF or a reading link, so that visitors can read this issue.");
    },
    admin: {
      description:
        "Optional if there is a PDF. A page elsewhere, such as Google Drive. Set it to “Anyone with the link” and check it in a private window: this website cannot manage or protect that file.",
      placeholder: "https://",
    },
  },
];

const credits: Field = {
  name: "credits",
  type: "array",
  label: "Credits",
  labels: { singular: "Credit", plural: "Credits" },
  maxRows: 20,
  admin: {
    initCollapsed: true,
    components: { RowLabel: "/admin/fields/publication-rows#CreditTitle" },
    description: "Optional. Only what is printed in the issue, for example the editors or the advisory panel. Drag to reorder.",
  },
  fields: [
    line("role", "Role", 80, { required: true, placeholder: "Editor" }),
    line("names", "Names", 600, { required: true, description: "Put a comma between two names." }),
  ],
};

/** Set by cms/issue-address.ts and by nothing else. */
const nameFields: Field[] = [
  { name: "title", type: "text" },
  { name: "slug", type: "text", unique: true, index: true },
  // Addresses it had before a volume number was corrected. They lead to the present one.
  { name: "formerSlugs", type: "text", hasMany: true, index: true },
].map((field) => ({ ...field, access: { create: nobody, update: nobody }, admin: { hidden: true } }) as Field);

export const Publications = publishable({
  slug: "publications",
  labels: { singular: "Publication", plural: "Publications" },
  admin: {
    group: "Content",
    description: "Ceteris Paribus and BSDED, one entry for each volume.",
    useAsTitle: "title",
    defaultColumns: ["title", "coverPreview", "reading", "_status", "year", "updatedAt"],
    listSearchableFields: ["title", "theme", "articles.title", "articles.authors"],
    preview: (doc) => (doc.id ? previewUrl("publications", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultSort: ["series", "-volume"],
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: { afterError: [explainConflict], beforeChange: [manageIssue] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Issue", description: "What this volume is.", fields: issue },
        { label: "Articles", description: "The table of contents.", fields: [articles] },
        { label: "Reading", description: "Where visitors can read it: a PDF, a link, or both.", fields: reading },
        { label: "Credits", description: "Who made this issue.", fields: [credits] },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
      ],
    },
    {
      name: "place",
      type: "ui",
      admin: { position: "sidebar", components: { Field: "/admin/fields/publication-place#PublicationPlace" }, disableListColumn: true },
    },
    { name: "coverPreview", label: "Cover", type: "ui", admin: { components: { Cell: "/admin/fields/cover-cell#PublicationCoverCell", Field: "/admin/fields/nothing#Nothing" } } },
    { name: "reading", label: "Reading", type: "ui", admin: { components: { Cell: "/admin/fields/publication-cells#ReadingCell", Field: "/admin/fields/nothing#Nothing" } } },
    ...nameFields,
    assetClaimField,
  ],
});
