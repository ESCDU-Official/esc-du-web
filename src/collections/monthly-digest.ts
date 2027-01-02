import { type CollectionBeforeChangeHook, type Field, type TextareaField, type TextField } from "payload";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { assetClaimField, visibleAssets } from "../cms/assets";
import { blogEditor } from "../cms/editor";
import { calendar, characterCount, INCOMPLETE, incompleteFields, line, nameFields, paragraph, paragraphs, referencesField, seoFields, videoField } from "../cms/fields";
import { editions } from "../cms/issue-address";
import { previewUrl } from "../cms/preview-url";
import { contactDetailsIn, studentNumbersIn } from "../cms/public-text";
import { publishable } from "../cms/publishing";
import { refusal, type Reason } from "../cms/refusal";
import { notInTheFuture, readingAddress } from "../cms/validate";
import { ARTICLE_FILE_LIMIT, citationProblem, readingMinutes } from "../content/blog";
import { digestEditions, isFutureMonth, sourcesOf } from "../content/digest";
import { contentLanguages, isMonth, months } from "../content/publications";
import { videoId } from "../content/video";
import type { DigestEdition } from "../payload-types";

const page = { noun: "edition", section: "monthly-digest" };

type Value = string | null | undefined;
type Context = { data: unknown };

const edition: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "month",
        type: "select",
        required: true,
        options: months.map((label, i) => ({ label, value: String(i + 1) })),
        validate: (value: unknown, { data }: Context) => {
          if (!isMonth(value)) return "Choose the month that this edition is about";
          return !isFutureMonth(value, (data as DigestEdition).year) || "This month is still to come";
        },
        admin: { width: "50%", description: "The month it is about, not the day on which it appeared." },
      },
      {
        name: "year",
        type: "number",
        required: true,
        index: true,
        defaultValue: () => Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 4)),
        validate: (value: unknown) => (Number.isInteger(value) && Number(value) >= 1973 && Number(value) <= 2100) || "Enter a year such as 2022",
        admin: { width: "50%", description: "Never guess. Without the month and the year, an edition stays a draft." },
      },
    ],
  },
  {
    type: "row",
    fields: [
      {
        name: "edition",
        label: "Edition type",
        type: "select",
        required: true,
        defaultValue: "general",
        options: Object.entries(digestEditions).map(([value, { label }]) => ({ label, value })),
        admin: { width: "50%", description: "One month can have one edition of each type." },
      },
      {
        name: "language",
        label: "Main language",
        type: "select",
        required: true,
        defaultValue: "bn",
        options: Object.entries(contentLanguages).map(([value, label]) => ({ label, value })),
        admin: { width: "50%", description: "An article in another language can say so itself." },
      },
    ],
  },
  {
    ...line("customTitle", 200, { label: "Title" }),
    admin: {
      description: "Optional, for an edition with a title of its own. Leave it empty to use the suggested one.",
      components: { afterInput: ["/admin/fields/digest-fields#SuggestedTitle"] },
    },
  } as TextField,
  {
    ...paragraphs("summary", 800, { label: "Introduction" }),
    admin: {
      description: "Optional. A few sentences about what this edition covers. The archive shows how it begins.",
      components: characterCount("summary", 300),
    },
  } as TextareaField,
  {
    name: "cover",
    label: "Cover photograph",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. Shown whole. If there is a video, it is the picture that visitors see before they play it, so a wide one works best." },
  },
  {
    name: "publishedOn",
    label: "First published on",
    type: "date",
    validate: (value: unknown) => {
      if (!value) return true;
      if (new Date(value as string).getUTCFullYear() < 1973) return "Check the year of this date";
      return notInTheFuture(value);
    },
    admin: {
      width: "50%",
      date: calendar,
      description: "Optional, and only if it is known, for example from the former website. It is shown on the page. It publishes nothing by itself and is never filled in for you.",
    },
  },
];

const media: Field[] = [
  videoField("Optional. A link to one video. It stays on YouTube, and visitors load it only when they press Play."),
  {
    name: "pdf",
    label: "PDF",
    type: "upload",
    relationTo: "documents",
    admin: {
      description: "Optional. Stored by the Center. Visitors can read it in their browser or download it.",
      components: { afterInput: ["/admin/fields/publication-pdf#PdfSize"] },
    },
  },
  {
    name: "readingLink",
    label: "Reading link",
    type: "text",
    hooks: { beforeValidate: [({ value }) => (typeof value === "string" ? value.trim() : value)] },
    validate: (value: Value) => (videoId(value) ? "This is a video. Enter it under YouTube video" : readingAddress(value)),
    admin: {
      description:
        "Optional. This edition on another website, such as Google Drive. Set it to “Anyone with the link” and check it in a private window: this website cannot protect that page, change it or take it offline.",
      placeholder: "https://",
    },
  },
];

const NAMES = "As published. Put a comma between two names.";

const articles: Field = {
  name: "articles",
  type: "array",
  label: "Articles",
  labels: { singular: "Article", plural: "Articles" },
  maxRows: 30,
  admin: {
    initCollapsed: true,
    components: { RowLabel: "/admin/fields/digest-fields#DigestArticleTitle" },
    description:
      "Optional. The written pieces of this edition, in order. Drag to reorder: links that readers have shared to one article keep working. They belong to this edition and do not appear in the ESC Blog.",
  },
  fields: [
    line("title", 250, { required: true, description: "As published, in English or Bangla." }),
    {
      type: "row",
      fields: [
        line("authors", 300, { label: "Authors", width: "70%", description: `Optional. ${NAMES}` }),
        {
          name: "language",
          type: "select",
          options: [
            { label: "English", value: "en" },
            { label: "Bangla", value: "bn" },
          ],
          admin: { width: "30%", description: "Only if it differs from the edition." },
        },
      ],
    },
    { ...paragraph("summary", 300), admin: { description: "Optional. Shown under the title." } } as TextareaField,
    {
      name: "body",
      label: "Text",
      type: "richText",
      required: true,
      editor: blogEditor,
      admin: { description: "Type / on an empty line, or press + in the toolbar, to add an image (“Upload”), a table or a line. The button next to + adds a note or a citation." },
    },
    referencesField("Optional. Numbered in this order under this article. After you move one, check the citations in the text: they go by number."),
  ],
};

const credits: Field = {
  name: "credits",
  type: "array",
  label: "Contributors",
  labels: { singular: "Contributor", plural: "Contributors" },
  maxRows: 40,
  admin: {
    initCollapsed: true,
    components: { RowLabel: "/admin/fields/publication-rows#CreditTitle" },
    description:
      "Optional. One entry for each role, or one without a role for a plain list of names. Drag to reorder. Never add an ID, email address or phone number, because all of this is public.",
  },
  fields: [
    line("role", 80, { label: "Role", description: "Optional, in your own words: Editor, Researcher, Presenter, Video editor … Leave it empty if it is not known." }),
    paragraph("names", 1000, { label: "Names", required: true, description: NAMES }),
  ],
};

const written = (articles: DigestEdition["articles"]) => (articles ?? []).filter(({ body }) => readingMinutes(body)).length;

/** "Contributor 2", for a message that is read far from the field itself. */
const rowLabel = (path: string) => {
  const [list, row] = path.split(".");
  return list === "credits" ? `Contributor ${Number(row) + 1}` : `Authors of article ${Number(row) + 1}`;
};

/** What only the whole edition can tell. Like every check, it applies when an edition is published; drafts may be unfinished. */
const checkEdition: CollectionBeforeChangeHook = ({ collection, data, originalDoc, req }) => {
  const whole = { ...originalDoc, ...data } as DigestEdition;
  const withText = written(whole.articles);
  if (data._status === "published") {
    const list = whole.articles ?? [];
    const people = { articles: list.map(({ authors }) => ({ authors })), credits: whole.credits };
    const errors: Reason[] = [];
    if (whole.incomplete) errors.push({ path: "incomplete", label: "Incomplete edition", message: INCOMPLETE });
    // Something was entered but is refused: its own field says why, and must not be drowned out.
    const typed = whole.video?.trim() || whole.readingLink?.trim();
    if (!typed && !sourcesOf({ ...whole, written: withText }).length) {
      const message = "Add a video, a PDF, a reading link or an article with text";
      errors.push({ path: "video", label: "Something to watch or read", message });
    }
    list.forEach((article, i) => {
      if (!readingMinutes(article.body)) errors.push({ path: `articles.${i}.body`, label: `Text of article ${i + 1}`, message: "Write the text of this article, or remove the article" });
      const citation = citationProblem(article.body, article.references?.length ?? 0, "with this article");
      if (citation) errors.push({ path: `articles.${i}.body`, label: `Text of article ${i + 1}`, message: citation });
    });
    if (visibleAssets(collection.flattenedFields, whole).length > ARTICLE_FILE_LIMIT) {
      errors.push({ path: "articles", label: "Articles", message: `An edition can hold up to ${ARTICLE_FILE_LIMIT} photographs and PDFs` });
    }
    for (const { detail, path } of contactDetailsIn(people)) errors.push({ path, label: rowLabel(path), message: `This contains ${detail}. It would be public.` });
    for (const path of studentNumbersIn(people)) {
      if (!errors.some((error) => error.path === path)) errors.push({ path, label: rowLabel(path), message: "This contains a number that may be a student ID. It would be public." });
    }
    if (errors.length) throw refusal(collection.slug, errors, req);
  }
  return { ...data, written: withText };
};

export const MonthlyDigest = publishable({
  slug: "monthly-digest",
  labels: { singular: "Digest edition", plural: "Monthly Digest" },
  typescript: { interface: "DigestEdition" },
  admin: {
    group: "Publications and resources",
    description: "One entry for each edition: a video, a PDF, a link, written articles, or any of these together.",
    useAsTitle: "title",
    defaultColumns: ["title", "_status", "incomplete", "contents", "updatedAt"],
    listSearchableFields: ["title", "articles.title", "articles.authors", "credits.names", "slug"],
    preview: (doc) => (doc.id ? previewUrl("monthly-digest", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  // A text that links to an edition needs no more than this.
  defaultPopulate: { slug: true, title: true },
  // The address begins with the year and the month.
  defaultSort: "-slug",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: { afterError: editions.afterError, beforeChange: [checkEdition, editions.name] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Edition", description: "Which month this is, and what it covers.", fields: edition },
        { label: "Video & PDF", description: "What visitors can watch or open. One is enough, and none is needed if there are articles.", fields: media },
        { label: "Articles", description: "What visitors read on the page itself.", fields: [articles] },
        {
          label: "Contributors & sources",
          description: "Who made this edition, and what it is based on.",
          fields: [credits, referencesField("Optional. Sources of the edition as a whole. The sources of one article are entered with that article.")],
        },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
      ],
    },
    {
      name: "place",
      type: "ui",
      admin: { position: "sidebar", components: { Field: "/admin/fields/digest-fields#DigestPlace" }, disableListColumn: true },
    },
    { name: "contents", label: "Contents", type: "ui", admin: { components: { Cell: "/admin/fields/digest-cells#ContentsCell", Field: "/admin/fields/nothing#Nothing" } } },
    ...incompleteFields(
      "edition",
      "For an edition of which something is lost, such as the end of its articles. It stays a private draft until you remove this mark.",
      "The texts after “Read More”",
    ),
    // Set by `checkEdition` and by nothing else, so that lists need not read the texts.
    { name: "written", type: "number", access: { create: nobody, update: nobody }, admin: { hidden: true } },
    ...nameFields,
    assetClaimField,
  ],
});
