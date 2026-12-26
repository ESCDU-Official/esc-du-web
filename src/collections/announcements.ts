import type { Field } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { articleEditor } from "../cms/editor";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { manageSlug } from "../cms/slug";
import { linkAddress } from "../cms/validate";
import { announcementCategories } from "../content/announcements";

const counter = (path: string, ideal: number) => ({
  afterInput: [{ path: "/admin/fields/character-count#CharacterCount", clientProps: { path, ideal } }],
});

const calendar = { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" } as const;

const content: Field[] = [
  { name: "title", type: "text", required: true, maxLength: 160 },
  {
    type: "row",
    fields: [
      {
        name: "category",
        type: "select",
        required: true,
        options: Object.entries(announcementCategories).map(([value, label]) => ({ label, value })),
        admin: { width: "50%" },
      },
      {
        name: "language",
        type: "select",
        required: true,
        defaultValue: "en",
        options: [
          { label: "English", value: "en" },
          { label: "Bangla", value: "bn" },
        ],
        admin: { width: "50%", description: "The main language of the text. It selects the right lettering." },
      },
    ],
  },
  {
    name: "summary",
    type: "textarea",
    required: true,
    maxLength: 300,
    admin: {
      description: "One or two sentences, shown in the list of announcements and under the title.",
      components: counter("summary", 200),
    },
  },
  {
    name: "featuredImage",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. Wide images work best." },
  },
  { name: "body", label: "Text", type: "richText", required: true, editor: articleEditor },
  {
    name: "attachments",
    label: "PDF documents",
    type: "upload",
    relationTo: "documents",
    hasMany: true,
    maxRows: 10,
    admin: { description: "Optional. Listed under the text for visitors to open." },
  },
];

const action: Field = {
  name: "action",
  label: "Action button",
  type: "group",
  admin: { description: "Optional, for example a link to a submission form." },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "label",
          type: "text",
          maxLength: 40,
          validate: (value: string | null | undefined, { siblingData }: { siblingData: { url?: string } }) =>
            !siblingData.url || Boolean(value?.trim()) || "Add the text for the button",
          admin: { width: "50%", placeholder: "Submit your abstract" },
        },
        {
          name: "url",
          label: "Link",
          type: "text",
          validate: (value: string | null | undefined, { siblingData }: { siblingData: { label?: string } }) =>
            siblingData.label && !value ? "Add the link for the button" : linkAddress(value),
          admin: { width: "50%", placeholder: "https://" },
        },
      ],
    },
  ],
};

const seo: Field = {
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
        description: "Leave empty to use the announcement’s title.",
        components: counter("seo.title", 60),
      },
    },
    {
      name: "description",
      label: "Search description",
      type: "textarea",
      maxLength: 200,
      admin: {
        description: "Leave empty to use the summary.",
        components: counter("seo.description", 160),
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
    { name: "preview", type: "ui", admin: { components: { Field: "/admin/fields/search-preview#SearchPreview" } } },
  ],
};

export const Announcements = publishable({
  slug: "announcements",
  labels: { singular: "Announcement", plural: "Announcements" },
  admin: {
    group: "Content",
    description: "Notices, calls for papers and calls for write-ups.",
    useAsTitle: "title",
    defaultColumns: ["title", "category", "_status", "publicationDate", "updatedAt"],
    listSearchableFields: ["title", "summary", "slug"],
    preview: (doc) => (doc.id ? previewUrl("announcements", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultSort: "-publicationDate",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: { beforeValidate: [manageSlug("announcement")] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Content", description: "What visitors read.", fields: content },
        {
          label: "Deadline & action",
          description: "For calls that ask people to do something by a date.",
          fields: [
            {
              name: "deadline",
              type: "date",
              admin: { date: calendar, description: "Optional. Open until the end of this day, Dhaka time." },
            },
            action,
          ],
        },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seo] },
      ],
    },
    {
      name: "publicationDate",
      type: "date",
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        position: "sidebar",
        date: calendar,
        description: "The date shown on the website. A future date does not delay publishing.",
      },
    },
    {
      name: "pinnedUntil",
      label: "Pinned until",
      type: "date",
      admin: { position: "sidebar", date: calendar, description: "Optional. Keeps this at the top of the list through this day." },
    },
    {
      name: "slug",
      label: "Page address",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { position: "sidebar", components: { Field: "/admin/fields/slug#SlugField" } },
    },
  ],
});
