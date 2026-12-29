import {
  BlockquoteFeature,
  BlocksFeature,
  BoldFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  StrikethroughFeature,
  SubscriptFeature,
  SuperscriptFeature,
  UnderlineFeature,
  UnorderedListFeature,
  UploadFeature,
} from "@payloadcms/richtext-lexical";
import type { Block } from "payload";
import { linkAddress } from "./validate";

/** What every article can hold. All of it has a matching style on the website. */
const articleFeatures = [
  FixedToolbarFeature(),
  InlineToolbarFeature(),
  ParagraphFeature(),
  HeadingFeature({ enabledHeadingSizes: ["h2", "h3", "h4"] }),
  BoldFeature(),
  ItalicFeature(),
  UnderlineFeature(),
  StrikethroughFeature(),
  UnorderedListFeature(),
  OrderedListFeature(),
  BlockquoteFeature(),
  HorizontalRuleFeature(),
  LinkFeature({
    enabledCollections: ["announcements", "events", "publications", "blog", "monthly-digest", "summits"],
    fields: ({ defaultFields }) =>
      defaultFields.map((field) =>
        "name" in field && field.name === "url" && field.type === "text" && !field.hasMany
          ? { ...field, hasMany: false, validate: (value: string | null | undefined) => linkAddress(value) }
          : field,
      ),
  }),
  UploadFeature({
    collections: { media: { fields: [{ name: "caption", type: "text", maxLength: 200 }] } },
    enabledCollections: ["media"],
  }),
];

/** The editor of announcements, events and other pages. */
export const articleEditor = lexicalEditor({ features: articleFeatures });

const note: Block = {
  slug: "note",
  labels: { singular: "Note", plural: "Notes" },
  admin: { components: { Label: "/admin/fields/blog-fields#NoteLabel" } },
  fields: [
    {
      name: "text",
      label: "Note",
      type: "textarea",
      required: true,
      maxLength: 1000,
      admin: { description: "The website numbers the notes by itself and lists them under the article." },
    },
  ],
};

const citation: Block = {
  slug: "citation",
  labels: { singular: "Citation", plural: "Citations" },
  admin: { components: { Label: "/admin/fields/blog-fields#CitationLabel" } },
  fields: [
    {
      name: "reference",
      label: "Number of the reference",
      type: "number",
      required: true,
      min: 1,
      max: 200,
      validate: (value: unknown) => (Number.isInteger(value) && Number(value) >= 1) || "Enter the number of a reference, such as 2",
      admin: { description: "Its place in the article’s list of references. Check the citations again after you move a reference." },
    },
  ],
};

/** The editor of the ESC Blog and the Monthly Digest. Adds what academic writing needs: tables, notes, citations, and raised and lowered characters for simple formulas. */
export const blogEditor = lexicalEditor({
  features: [
    ...articleFeatures,
    SuperscriptFeature(),
    SubscriptFeature(),
    EXPERIMENTAL_TableFeature(),
    BlocksFeature({ inlineBlocks: [note, citation] }),
  ],
});
