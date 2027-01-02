import type { Field } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { articleEditor } from "../cms/editor";
import { attachmentsField, calendar, characterCount, languageField, seoFields, slugField } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { manageSlug } from "../cms/slug";
import { linkAddress } from "../cms/validate";
import { announcementCategories } from "../content/announcements";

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
      languageField,
    ],
  },
  {
    name: "summary",
    type: "textarea",
    required: true,
    maxLength: 300,
    admin: {
      description: "One or two sentences, shown in the list of announcements and under the title.",
      components: characterCount("summary", 200),
    },
  },
  {
    name: "featuredImage",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. Wide images work best." },
  },
  { name: "body", label: "Text", type: "richText", required: true, editor: articleEditor },
  attachmentsField,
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

const page = { noun: "announcement", section: "announcements", dateField: "publicationDate" };

export const Announcements = publishable({
  slug: "announcements",
  labels: { singular: "Announcement", plural: "Announcements" },
  admin: {
    group: "News and events",
    description: "Notices, calls for papers and calls for write-ups.",
    useAsTitle: "title",
    defaultColumns: ["title", "_status", "category", "publicationDate", "updatedAt"],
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
  hooks: { beforeValidate: [manageSlug(page)] },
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
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
      ],
    },
    {
      name: "check",
      type: "ui",
      admin: {
        position: "sidebar",
        disableListColumn: true,
        components: {
          Field: {
            path: "/admin/fields/publish-check#PublishCheck",
            clientProps: {
              section: "announcements",
              needs: [
                { path: "title", name: "title" },
                { path: "category", name: "category" },
                { path: "summary", name: "summary" },
                { path: "body", name: "text" },
                { path: "publicationDate", name: "publication date" },
              ],
            },
          },
        },
      },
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
    slugField(page),
  ],
});
