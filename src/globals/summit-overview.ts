import type { ArrayField, Field, TextareaField, TextField } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { characterCount, line, paragraph, paragraphs, rowLabel, seoFields } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { keepContactDetailsOut } from "../cms/public-text";
import { publishableGlobal } from "../cms/publishing";
import { pageIntros } from "../content/site";

const milestones: ArrayField = {
  name: "milestones",
  type: "array",
  labels: { singular: "Milestone", plural: "Milestones" },
  maxRows: 40,
  admin: {
    initCollapsed: true,
    ...rowLabel("Milestone"),
    description: "Optional. Moments in the history of the Summit as a whole, in order of year. The editions themselves are listed by the website, so do not repeat them here.",
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "year",
          type: "number",
          validate: (value: unknown) =>
            value === null || value === undefined || value === "" || (Number.isInteger(value) && Number(value) >= 1973 && Number(value) <= new Date().getFullYear() + 1) || "Enter a year such as 2018",
          admin: { width: "25%", description: "Leave empty if it is not known." },
        },
        line("title", 160, { label: "What happened", required: true, width: "75%" }),
      ],
    },
    paragraph("description", 400, { description: "Optional." }),
  ],
};

const introduction: Field[] = [
  {
    ...paragraph("lead", 400, { label: "Opening introduction", required: true }),
    admin: { description: "What the Summit is, in one or two sentences.", components: characterCount("lead", 200) },
  } as TextareaField,
  {
    ...paragraphs("about", 4000, { label: "About the Summit" }),
    admin: { description: "Optional. How it began and what it is for.", components: characterCount("about", 1200) },
  } as TextareaField,
  { name: "photo", label: "Main photograph", type: "upload", relationTo: "media", admin: { description: "Optional. A wide photograph works best." } },
  { ...line("photoCaption", 160, { label: "Caption" }), admin: { description: "Optional.", condition: (data) => Boolean(data?.photo) } } as TextField,
];

/** What belongs to no single Summit. The page works without it, so it can be unpublished again. */
export const SummitOverview = publishableGlobal(
  {
    slug: "summit-overview",
    label: "Summit Overview",
    typescript: { interface: "SummitOverview" },
    admin: {
      group: "News and events",
      description: "The introduction to the Bangladesh Economics Summit as a series. Each edition is entered under Economics Summits, and is listed by itself.",
      preview: () => previewUrl("summit-overview"),
    },
    access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
    hooks: { beforeChange: [keepContactDetailsOut] },
    fields: [
      {
        type: "tabs",
        tabs: [
          { label: "Introduction", description: "The top of the page.", fields: introduction },
          { label: "Milestones", description: "A short history.", fields: [milestones] },
          {
            label: "Search & sharing",
            description: "How this page looks in Google and on social media.",
            fields: [seoFields({ noun: "page", section: "summits", single: { title: pageIntros.summits.title, summary: { field: "lead", label: "opening introduction" }, image: "main photograph" } })],
          },
        ],
      },
    ],
  },
  { withdrawable: true },
);
