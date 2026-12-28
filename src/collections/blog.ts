import { ValidationError, type CollectionBeforeChangeHook, type Field, type TextareaField, type TextField } from "payload";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { visibleAssets } from "../cms/assets";
import { blogEditor } from "../cms/editor";
import {
  attachmentsField,
  calendar,
  characterCount,
  INCOMPLETE,
  incompleteFields,
  languageField,
  line,
  paragraph,
  paragraphs,
  portraitFraming,
  referencesField,
  seoFields,
  slugField,
} from "../cms/fields";
import { isTaken } from "../cms/issue-address";
import { previewUrl } from "../cms/preview-url";
import { contactDetailsIn } from "../cms/public-text";
import { publishable } from "../cms/publishing";
import { manageSlug } from "../cms/slug";
import { notInTheFuture, webAddress } from "../cms/validate";
import { ARTICLE_FILE_LIMIT, blogTopics, citationProblem, isMeaninglessAddress, readingMinutes } from "../content/blog";
import type { BlogArticle } from "../payload-types";

const page = { noun: "article", section: "blog", dateField: "publicationDate" };

type Value = string | null | undefined;

const content: Field[] = [
  line("title", 200, { required: true, description: "As published, in English or Bangla." }),
  {
    type: "row",
    fields: [
      {
        name: "publicationDate",
        type: "date",
        required: true,
        index: true,
        defaultValue: () => new Date().toISOString(),
        validate: (value: unknown) => {
          if (!value) return "Enter the date of publication";
          if (new Date(value as string).getUTCFullYear() < 1973) return "Check the year of this date";
          return notInTheFuture(value) === true || "This day is still to come. The website has no timed publishing: an article appears as soon as you publish it";
        },
        admin: {
          width: "50%",
          date: calendar,
          description: "Shown to readers, and used for the order and the archive. For an older article, enter the day it first appeared.",
        },
      },
      languageField,
    ],
  },
  {
    ...paragraph("summary", 300, { required: true }),
    admin: {
      description: "One or two sentences, shown in lists and under the title.",
      components: characterCount("summary", 200),
    },
  } as TextareaField,
  {
    name: "topic",
    type: "select",
    options: Object.entries(blogTopics).map(([value, label]) => ({ label, value })),
    admin: { description: "Optional. Readers can filter by it once articles with two different topics are published. Leave it empty if you are not sure." },
  },
  {
    name: "featuredImage",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional: an article looks complete without one. Shown whole above the text. Its credit is entered with the image, in Media." },
  },
  {
    ...line("featuredCaption", 200, { label: "Caption" }),
    admin: { description: "Optional.", condition: (data) => Boolean(data?.featuredImage) },
  } as TextField,
  {
    name: "body",
    label: "Text",
    type: "richText",
    required: true,
    editor: blogEditor,
    admin: {
      description:
        "Type / on an empty line, or press + in the toolbar, to add an image (“Upload”), a table or a line. The button next to + adds a note or a citation where you are writing. Symbols such as Σ, β and ≤ can be typed or pasted.",
    },
  },
];

const authors: Field = {
  name: "authors",
  type: "array",
  labels: { singular: "Author", plural: "Authors" },
  required: true,
  minRows: 1,
  maxRows: 12,
  admin: {
    initCollapsed: true,
    components: { RowLabel: { path: "/admin/fields/committee-members#MemberTitle", clientProps: { noun: "author" } } },
    description:
      "In the order of the byline. Drag to reorder. Only the name is needed. These details belong to this article: changing them here changes no other article. Never add an ID, email address or phone number, because all of this is public.",
  },
  fields: [
    {
      type: "row",
      fields: [
        line("name", 100, { label: "Full name", required: true, width: "50%", description: "As the author writes it, in English or Bangla." }),
        line("position", 160, { label: "Designation or affiliation", width: "50%", description: "Optional. As it was when the article appeared." }),
      ],
    },
    paragraphs("biography", 600, { label: "Short biography", description: "Optional. Up to 600 characters." }),
    { name: "photo", label: "Portrait", type: "upload", relationTo: "media", admin: { description: "Optional. An upright photograph works best." } },
    ...portraitFraming("author"),
    {
      ...line("profile", 300, { label: "Professional profile" }),
      validate: (value: Value) => webAddress(value),
      admin: { description: "Optional, and only with the author’s permission. For example LinkedIn or a university page.", placeholder: "https://" },
    } as TextField,
  ],
};

const references = referencesField("Optional. Numbered in this order under the article. Drag to reorder, and then check the citations in the text: they go by number.");

/** What only the whole article can tell. Like every check, it applies when an article is published; drafts may be unfinished. */
const checkArticle: CollectionBeforeChangeHook = ({ collection, data, originalDoc, req }) => {
  const article = { ...originalDoc, ...data } as Partial<BlogArticle>;
  const minutes = readingMinutes(article.body);
  if (data._status === "published") {
    const citation = citationProblem(article.body, article.references?.length ?? 0);
    const errors = [
      // Its own check on the field shows this in the editor. This one also covers every other way to publish.
      article.incomplete && { path: "incomplete", label: "Incomplete article", message: INCOMPLETE },
      !minutes && { path: "body", label: "Text", message: "Write the text of the article" },
      // Without a title there is nothing to name the address after, and the title's own message comes first.
      Boolean(article.title?.trim()) && isMeaninglessAddress(article.slug) && {
        path: "slug",
        label: "Page address",
        message: "Type a short address in English, such as budget-2020-analysis. It becomes permanent when the article is published",
      },
      citation && { path: "body", label: "Text", message: citation },
      visibleAssets(collection.flattenedFields, article).length > ARTICLE_FILE_LIMIT && {
        path: "body",
        label: "Text",
        message: `An article can hold up to ${ARTICLE_FILE_LIMIT} photographs and PDFs`,
      },
      ...contactDetailsIn({ authors: article.authors }).map(({ detail, path }) => ({ path, message: `This contains ${detail}. It would be public.` })),
    ].filter((error) => error !== false && error !== undefined && error !== null);
    if (errors.length) throw new ValidationError({ collection: collection.slug, errors: errors as { label?: string; message: string; path: string }[], req }, req.t);
  }
  return { ...data, readingMinutes: minutes };
};

const sidebar: Field[] = [
  {
    name: "place",
    type: "ui",
    admin: { position: "sidebar", components: { Field: "/admin/fields/blog-fields#ArticlePlace" }, disableListColumn: true },
  },
  ...incompleteFields(
    "article",
    "For an article of which part of the text or its details is lost. It stays a private draft until you remove this mark.",
    "The text after the third paragraph",
  ),
  {
    name: "featured",
    label: "Lead article",
    type: "checkbox",
    defaultValue: false,
    index: true,
    admin: {
      position: "sidebar",
      description:
        "Puts this article at the top of the Blog once it is published. If several are marked, the one with the latest publication date leads. If none is, the latest article does.",
    },
  },
  {
    name: "leading",
    type: "ui",
    admin: { position: "sidebar", components: { Field: "/admin/fields/blog-fields#LeadNote" }, disableListColumn: true },
  },
];

export const Blog = publishable({
  slug: "blog",
  labels: { singular: "Article", plural: "ESC Blog" },
  typescript: { interface: "BlogArticle" },
  admin: {
    group: "Content",
    description: "Articles and write-ups, one entry for each. Older ones keep their original date.",
    useAsTitle: "title",
    defaultColumns: ["title", "incomplete", "_status", "language", "publicationDate", "updatedAt"],
    listSearchableFields: ["title", "summary", "authors.name", "slug"],
    preview: (doc) => (doc.id ? previewUrl("blog", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  // A text that links to an article needs no more than this.
  defaultPopulate: { slug: true, title: true },
  defaultSort: "-publicationDate",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: {
    beforeValidate: [manageSlug(page, { refuseTaken: true })],
    beforeChange: [checkArticle],
    afterError: [
      ({ error }) =>
        isTaken(error)
          ? { response: { errors: [{ message: "Another change to the same article is being saved. Please try again in a moment." }] }, status: 409 }
          : undefined,
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Content", description: "What visitors read.", fields: content },
        { label: "Authors", description: "Who wrote it, for the byline and the end of the article.", fields: [authors] },
        { label: "References & documents", description: "Sources, and PDFs that support the article.", fields: [references, attachmentsField] },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
      ],
    },
    ...sidebar,
    // Set by `checkArticle` and by nothing else, so that lists need not read the text.
    { name: "readingMinutes", type: "number", access: { create: nobody, update: nobody }, admin: { hidden: true } },
    slugField(page),
  ],
});
