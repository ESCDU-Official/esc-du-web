import { ValidationError, type AfterErrorHook, type CollectionBeforeChangeHook, type Field, type FieldAccess, type NumberField, type TextareaField, type TextField } from "payload";
import { publicReadsPublished, signedIn, signedInField } from "../cms/access";
import { assetClaimField } from "../cms/assets";
import { bookLookAlikes } from "../cms/book-check";
import { calendar, characterCount, INCOMPLETE, incompleteFields, line, paragraphs, slugField, takenField } from "../cms/fields";
import { isTaken, keepApart, type OnlyOnce } from "../cms/issue-address";
import { previewUrl } from "../cms/preview-url";
import { contactDetailsIn } from "../cms/public-text";
import { publishable } from "../cms/publishing";
import { refusal, type Reason } from "../cms/refusal";
import { manageSlug } from "../cms/slug";
import { notInTheFuture, resourceLink } from "../cms/validate";
import { contributorRoles, disciplines, isbnKey, missingFromBook, placeKinds, PRICE_DAYS, priceShows, readingLevels } from "../content/books";
import { contentLanguages } from "../content/publications";
import type { Book } from "../payload-types";

const page = { noun: "book", section: "book-archive/books", dateField: "year" };

type Value = string | null | undefined;
type Context = { data: unknown };
const choices = (list: Record<string, string>) => Object.entries(list).map(([value, label]) => ({ label, value }));
/** What the whole entry lacks at this field, in words. */
const lack = (data: unknown, path: string) => missingFromBook(data as Book).find((one) => one.path === path)?.message ?? true;
const PRIVATE = "Only visible here, never on the website.";

const book: Field[] = [
  {
    ...line("title", 250, { label: "Title", required: true }),
    admin: {
      description: "As printed, with the subtitle, in English or Bangla.",
      components: { afterInput: [{ path: "/admin/fields/resource-fields#LookAlikes", clientProps: { by: "title", collection: "books" } }] },
    },
  } as TextField,
  {
    name: "authors",
    type: "array",
    labels: { singular: "Author", plural: "Authors" },
    maxRows: 20,
    validate: (rows: unknown, { data }: Context) => (Array.isArray(rows) && rows.length > 20 ? "Up to 20 authors" : lack(data, "authors")),
    admin: { initCollapsed: true, components: { Cell: "/admin/list-cells#NamesCell", RowLabel: "/admin/fields/book-fields#PersonTitle" }, description: "In the order in which they are printed. A collection can have an editor instead." },
    fields: [line("name", 120, { label: "Full name", required: true, description: "As printed, in English or Bangla." })],
  },
  {
    name: "contributors",
    label: "Editors and translators",
    type: "array",
    labels: { singular: "Person", plural: "Editors and translators" },
    maxRows: 20,
    admin: { initCollapsed: true, components: { RowLabel: "/admin/fields/book-fields#PersonTitle" }, description: "Optional." },
    fields: [
      {
        type: "row",
        fields: [
          line("name", 120, { label: "Full name", required: true, width: "60%" }),
          { name: "role", type: "select", required: true, options: choices(contributorRoles), admin: { width: "40%" } },
        ],
      },
    ],
  },
  {
    type: "row",
    fields: [
      {
        name: "discipline",
        label: "Main discipline",
        type: "select",
        required: true,
        index: true,
        options: choices(disciplines),
        validate: (_: unknown, { data }: Context) => lack(data, "discipline"),
        admin: { width: "50%" },
      },
      {
        name: "otherDisciplines",
        label: "Also belongs to",
        type: "select",
        hasMany: true,
        options: choices(disciplines),
        admin: { width: "50%", description: "Optional. It then appears on those pages as well." },
      },
    ],
  },
  {
    ...paragraphs("synopsis", 6000, { label: "Synopsis", required: true }),
    admin: { description: "What the book is about, in your own words. Do not copy the text of a publisher or a bookshop.", components: characterCount("synopsis", 1200) },
  } as TextareaField,
  line("synopsisBy", 200, { label: "Synopsis by", description: "Optional. Who wrote it, shown under it." }),
  {
    name: "cover",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. The front as an upright image that the Center may use. Without one, the website shows the title and the author on a plain binding." },
  },
];

const edition: Field[] = [
  {
    type: "row",
    fields: [
      line("publisher", 200, { label: "Publisher", width: "50%", description: "Optional." }),
      {
        name: "year",
        label: "Year of this edition",
        type: "number",
        index: true,
        validate: (value: unknown) => {
          if (value === null || value === undefined || value === "") return true;
          if (!Number.isInteger(value) || Number(value) < 1450) return "Enter a year such as 2011";
          return Number(value) <= new Date().getFullYear() || "This year is still to come";
        },
        admin: { width: "50%", description: "Optional. Never guess." },
      },
    ],
  },
  {
    type: "row",
    fields: [
      line("edition", 80, { label: "Edition", width: "50%", description: "Optional, such as “2nd, revised”. Each edition is an entry of its own." }),
      {
        name: "language",
        type: "select",
        index: true,
        options: choices(contentLanguages),
        admin: { width: "50%", description: "Optional. The language of the book itself." },
      },
    ],
  },
  {
    ...line("isbn", 20, { label: "ISBN" }),
    validate: (value: Value) => !value?.trim() || Boolean(isbnKey(value)) || "This is not a complete ISBN. Copy the 10 or 13 digits from the back of the book",
    admin: {
      description: "Optional, with 10 or 13 digits. Another edition has another one.",
      components: { afterInput: [{ path: "/admin/fields/resource-fields#LookAlikes", clientProps: { by: "isbn", collection: "books" } }] },
    },
  } as TextField,
  {
    name: "level",
    label: "Recommended reading level",
    type: "select",
    index: true,
    options: Object.entries(readingLevels).map(([value, { about, label }]) => ({ label: `${label} (${about.toLowerCase()})`, value })),
    admin: { description: "Optional. Your recommendation." },
  },
];

/** Visitors, and the website itself, get a price only while it is recent. Nobody needs to publish for it to disappear. */
const recentPrice: FieldAccess = ({ data, req }) => Boolean(req.user) || priceShows(data?.priceChecked);
const price = (name: "priceFrom" | "priceTo", label: string, description: string) =>
  ({
    name,
    label,
    type: "number",
    access: { read: recentPrice },
    validate: (value: unknown, { data }: Context) => {
      if (value !== null && value !== undefined && value !== "" && (!Number.isInteger(value) || Number(value) < 1 || Number(value) > 1_000_000)) return "Enter a whole number of taka";
      const { priceFrom, priceTo } = data as Book;
      if (name === "priceTo" && priceFrom && priceTo && priceTo < priceFrom) return "The higher price is below the lower one";
      return lack(data, name);
    },
    admin: { width: "33%", description },
  }) as NumberField;

const finding: Field[] = [
  {
    name: "places",
    label: "Where to find it",
    type: "array",
    labels: { singular: "Place", plural: "Places" },
    maxRows: 30,
    admin: { initCollapsed: true, components: { RowLabel: "/admin/fields/book-fields#PlaceTitle" }, description: "Optional. Bookshops, libraries and websites. A market such as Nilkhet needs no link." },
    fields: [
      {
        type: "row",
        fields: [
          line("name", 120, { label: "Name", required: true, width: "50%" }),
          { name: "kind", type: "select", required: true, defaultValue: "shop", options: Object.entries(placeKinds).map(([value, { label }]) => ({ label, value })), admin: { width: "50%" } },
        ],
      },
      {
        ...line("link", 500, { label: "Link" }),
        validate: (value: Value) => resourceLink(value),
        admin: { description: "Optional. The page of this book there. Never a link to a copy that the publisher has not allowed.", placeholder: "https://" },
      } as TextField,
      line("note", 160, { label: "Note", description: "Optional, such as “On order only”. Without a price: that goes below." }),
    ],
  },
  {
    type: "row",
    fields: [
      price("priceFrom", "Price from (BDT)", "Optional. The lowest price, or the only one."),
      price("priceTo", "Price to (BDT)", "Optional. The highest."),
      {
        name: "priceChecked",
        label: "Price checked on",
        type: "date",
        access: { read: recentPrice },
        validate: (value: unknown, { data }: Context) => (value ? notInTheFuture(value) : lack(data, "priceChecked")),
        admin: { width: "34%", date: calendar, description: `Needed with a price. Visitors see it, and the price disappears by itself after ${PRICE_DAYS} days.` },
      },
    ],
  },
  { name: "priceState", type: "ui", admin: { components: { Field: "/admin/fields/book-fields#PriceState" }, disableListColumn: true } },
];

const notes: Field[] = [
  { ...paragraphs("source", 1000, { label: "Where this entry comes from" }), access: { read: signedInField }, admin: { description: `For example the post on the old website. ${PRIVATE}` } } as TextareaField,
  { ...paragraphs("notes", 3000, { label: "Editorial notes" }), access: { read: signedInField }, admin: { description: `What is uncertain, or what an old post said about prices and shops. ${PRIVATE}` } } as TextareaField,
];

/** "Place 2", for a message that is read far from the field itself. */
function labelOf(path: string) {
  const [list, row] = path.split(".");
  const noun = ({ authors: "Author", contributors: "Editor or translator", places: "Place" } as Record<string, string>)[list];
  return noun ? `${noun} ${Number(row) + 1}` : (({ title: "Title", synopsis: "Synopsis", synopsisBy: "Synopsis by", publisher: "Publisher", edition: "Edition" }) as Record<string, string>)[path] ?? path;
}

const checkBook: CollectionBeforeChangeHook = ({ collection, data, originalDoc, req }) => {
  if (data._status !== "published") return data;
  const whole = { ...originalDoc, ...data } as Book;
  const { authors, contributors, edition, places, publisher, synopsis, synopsisBy, title } = whole;
  const shown = { title, synopsis, synopsisBy, publisher, edition, authors, contributors, places: places?.map(({ name, note }) => ({ name, note })) };
  const reasons: Reason[] = [
    ...(whole.incomplete ? [{ path: "incomplete", label: "Incomplete entry", message: INCOMPLETE }] : []),
    ...missingFromBook(whole).map(({ label, message, path }) => ({ label, message, path })),
    ...contactDetailsIn(shown).map(({ detail, path }) => ({ path, label: labelOf(path), message: `This contains ${detail}. It would be public.` })),
  ];
  if (reasons.length) throw refusal(collection.slug, reasons, req);
  return data;
};

const onlyOnce: OnlyOnce<Book>[] = [
  {
    key: ({ isbn }) => {
      const key = isbnKey(isbn);
      return key && `isbn ${key}`;
    },
    label: "ISBN",
    path: "isbn",
    exists: (title) => `Another book already has this ISBN: ${title}. Open that one instead. Another edition has an ISBN of its own`,
    inTrash: "A book in the trash has this ISBN. Restore it there, or delete it permanently",
  },
];
const BUSY = "Another book with the same address or ISBN is being saved. Please try again in a moment.";

/** When two people enter the same thing at once, the database refuses the second. This says so in words. */
const explain: AfterErrorHook = ({ error }) => {
  const unique = error instanceof ValidationError && error.data?.errors?.some(({ message, path }) => path === "taken" || (path === "slug" && /unique/i.test(message)));
  return isTaken(error) || unique ? { response: { errors: [{ message: BUSY }] }, status: 409 } : undefined;
};

export const Books = publishable({
  slug: "books",
  labels: { singular: "Book", plural: "Books" },
  admin: {
    group: "Publications and resources",
    description: "The ESC Book Archive: one entry for each book, or for each edition of it. It names books and where to find them, and holds none.",
    useAsTitle: "title",
    defaultColumns: ["title", "_status", "incomplete", "authors", "discipline", "updatedAt"],
    listSearchableFields: ["title", "authors.name", "contributors.name", "publisher", "isbn", "slug"],
    preview: (doc) => (doc.id ? previewUrl("books", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultPopulate: { slug: true, title: true },
  defaultSort: "-updatedAt",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  endpoints: [bookLookAlikes],
  hooks: {
    beforeValidate: [manageSlug(page, { refuseTaken: true })],
    beforeChange: [checkBook, keepApart("books", onlyOnce, BUSY)],
    afterError: [explain],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Book", description: "What it is, and what it is about.", fields: book },
        { label: "Edition", description: "Everything here is optional.", fields: edition },
        { label: "Where to find it", description: "Everything here is optional.", fields: finding },
        { label: "Private notes", description: "For you and later editors. Visitors never see this.", fields: notes },
      ],
    },
    {
      name: "place",
      type: "ui",
      admin: { position: "sidebar", components: { Field: "/admin/fields/book-fields#BookPlace" }, disableListColumn: true },
    },
    ...incompleteFields("entry", "For a book of which something is lost or not known yet. It stays a private draft until you remove this mark.", "The end of the synopsis"),
    {
      name: "featured",
      label: "Recommend this book",
      type: "checkbox",
      defaultValue: false,
      index: true,
      admin: { position: "sidebar", description: "Puts it on the first shelf of the Book Archive." },
    },
    slugField(page),
    takenField,
    assetClaimField,
  ],
});
