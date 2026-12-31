import { ValidationError, type AfterErrorHook, type CollectionBeforeChangeHook, type CollectionBeforeReadHook, type Field, type FieldAccess, type TextareaField, type TextField } from "payload";
import { upload as uploadRule } from "payload/shared";
import { publicReadsPublished, signedIn, signedInField } from "../cms/access";
import { assetClaimField } from "../cms/assets";
import { calendar, characterCount, INCOMPLETE, incompleteFields, line, paragraph, paragraphs, slugField, takenField } from "../cms/fields";
import { isTaken, keepApart, type OnlyOnce } from "../cms/issue-address";
import { linkKey } from "../cms/link-key";
import { previewUrl } from "../cms/preview-url";
import { contactDetailsIn, studentNumbersIn } from "../cms/public-text";
import { publishable } from "../cms/publishing";
import { refusal, type Reason } from "../cms/refusal";
import { lookAlikes } from "../cms/resource-check";
import { manageSlug } from "../cms/slug";
import { notInTheFuture, resourceLink } from "../cms/validate";
import { contentLanguages, months } from "../content/publications";
import {
  missingFromResource,
  resourceSections,
  resourceSubjects,
  resourceTypes,
  RIGHTS_NEEDED,
  rightsChoices,
  rightsConfirmed,
  rightsDiffer,
  showsLicence,
  sectionHas,
  typesOf,
  type SectionField,
} from "../content/resources";
import type { Resource } from "../payload-types";

const page = { noun: "resource", section: "resources", dateField: "year" };

type Value = string | null | undefined;
type Context = { data: unknown };
const choices = (list: Record<string, string>) => Object.entries(list).map(([value, label]) => ({ label, value }));
/** What the whole entry lacks at this field, in words. */
const lack = (data: unknown, path: string) => missingFromResource(data as Resource).find((one) => one.path === path)?.message ?? true;

/** A field that only some sections have. Elsewhere it keeps its content, but only the editor can read it. */
const inSections = (name: SectionField) => ({
  access: { read: (({ data, req }) => Boolean(req.user) || sectionHas(data?.section, name)) as FieldAccess },
  condition: (data: Partial<Resource> | undefined) => sectionHas(data?.section, name),
});

const what: Field[] = [
  {
    name: "section",
    label: "Where it belongs",
    type: "select",
    required: true,
    index: true,
    options: Object.entries(resourceSections).map(([value, { label }]) => ({ label, value })),
    validate: (value: unknown, { data }: Context) => (value ? true : lack(data, "section")),
    admin: { components: { afterInput: ["/admin/fields/resource-fields#SectionRule"] } },
  },
  {
    ...line("title", 250, { label: "Title", required: true }),
    admin: { description: "As printed, in English or Bangla.", components: { afterInput: [{ path: "/admin/fields/resource-fields#LookAlikes", clientProps: { by: "title" } }] } },
  } as TextField,
  {
    type: "row",
    fields: [
      {
        name: "type",
        type: "select",
        required: true,
        options: choices(resourceTypes),
        // The editor offers the types of the section. One that no longer fits stays until another is chosen.
        filterOptions: ({ data, options }) => {
          const fitting: readonly string[] = typesOf(data?.section);
          return options.filter((option) => typeof option !== "string" && fitting.includes(option.value));
        },
        validate: (_: unknown, { data }: Context) => lack(data, "type"),
        admin: { width: "50%", description: "The choices depend on where it belongs." },
      },
      {
        name: "language",
        type: "select",
        index: true,
        options: choices(contentLanguages),
        admin: { width: "50%", description: "Optional. The language of the resource itself." },
      },
    ],
  },
  {
    ...paragraph("summary", 400, { label: "Short description", required: true }),
    admin: { description: "One or two sentences: what it is, and whom it helps.", components: characterCount("summary", 200) },
  } as TextareaField,
  {
    name: "subjects",
    type: "select",
    hasMany: true,
    options: choices(resourceSubjects),
    admin: { description: "Optional. Leave it empty if you are not sure." },
  },
  {
    type: "row",
    fields: [
      {
        name: "year",
        label: "Year of publication",
        type: "number",
        index: true,
        validate: (value: unknown) => {
          if (value === null || value === undefined || value === "") return true;
          if (!Number.isInteger(value) || Number(value) < 1700) return "Enter a year such as 2020";
          return Number(value) <= new Date().getFullYear() || "This year is still to come";
        },
        admin: { width: "50%", description: "Optional. Never guess." },
      },
      {
        name: "month",
        type: "select",
        options: months.map((label, i) => ({ label, value: String(i + 1) })),
        validate: (value: unknown, { data }: Context) => (!value ? true : !months[Number(value) - 1] ? "Choose a month from the list" : Boolean((data as Resource).year) || "Enter the year as well"),
        admin: { width: "50%", description: "Optional." },
      },
    ],
  },
  {
    ...paragraphs("abstract", 5000, { label: "Abstract" }),
    access: inSections("abstract").access,
    admin: { condition: inSections("abstract").condition, description: "Optional. As written by the authors, or a fair summary.", components: characterCount("abstract", 1500) },
  } as TextareaField,
  {
    name: "cover",
    type: "upload",
    relationTo: "media",
    access: inSections("cover").access,
    // Where covers are not shown, the image stays private as well.
    custom: { shownWith: (data: Partial<Resource>) => sectionHas(data.section, "cover") },
    admin: { condition: inSections("cover").condition, description: "Optional. The front cover as an upright image." },
  },
];

const file: Field[] = [
  {
    name: "rights",
    label: "May the Center share a copy of the file?",
    type: "select",
    options: Object.entries(rightsChoices).map(([value, { label }]) => ({ label, value })),
    access: { read: signedInField },
    validate: (_: unknown, { data }: Context) => lack(data, "rights"),
    admin: {
      description: "Only needed for a PDF, and only visible here. That a file can be opened on the internet, also on Google Drive, does not mean that the Center may publish a copy.",
      components: { afterInput: ["/admin/fields/resource-fields#RightsNote"] },
    },
  },
  {
    ...line("licence", 120, { label: "Licence" }),
    validate: (value: Value, { data }: Context) => ((value?.length ?? 0) > 120 ? "Up to 120 characters" : lack(data, "licence")),
    admin: { condition: (data) => showsLicence(data?.rights), description: "Shown on the website, because open licences ask for it.", placeholder: "CC BY 4.0" },
  } as TextField,
  {
    ...paragraphs("permissionRecord", 1000, { label: "Record of the permission" }),
    access: { read: signedInField },
    validate: (value: Value, { data }: Context) => ((value?.length ?? 0) > 1000 ? "Up to 1,000 characters" : lack(data, "permissionRecord")),
    admin: { condition: (data) => data?.rights === "permission", description: "Who gave it, when, and for what. Only visible here, never on the website." },
  } as TextareaField,
  {
    name: "pdf",
    label: "PDF",
    type: "upload",
    relationTo: "documents",
    validate: (async (value: unknown, options: Context) => {
      const known = await uploadRule(value as never, options as never);
      return known === true && value && !rightsConfirmed((options.data as Resource).rights) ? RIGHTS_NEEDED : known;
    }) as never,
    admin: {
      // Never hidden while there is one, so that it can be removed.
      condition: (data) => rightsConfirmed(data?.rights) || Boolean(data?.pdf),
      description: "Optional if there is a link. Stored by the Center. The same file can be used by a Summit or a publication as well.",
      components: { afterInput: ["/admin/fields/publication-pdf#PdfSize", { path: "/admin/fields/resource-fields#LookAlikes", clientProps: { by: "pdf" } }] },
    },
  },
  {
    ...line("link", 500, { label: "Link" }),
    validate: (value: Value, { data }: Context) => {
      const valid = resourceLink(value);
      return valid === true ? lack(data, "link") : valid;
    },
    admin: {
      description: "Optional if there is a PDF. The page of the original source, where anyone can open it. This website cannot manage or protect what is there.",
      placeholder: "https://",
      components: { afterInput: ["/admin/fields/resource-fields#HttpNote", { path: "/admin/fields/resource-fields#LookAlikes", clientProps: { by: "link" } }] },
    },
  } as TextField,
];

const authors: Field = {
  name: "authors",
  type: "array",
  labels: { singular: "Author", plural: "Authors" },
  maxRows: 60,
  admin: {
    initCollapsed: true,
    components: { RowLabel: "/admin/fields/resource-fields#AuthorTitle" },
    description: "Optional, in the order in which they are printed. Drag to reorder. Never add an ID, email address or phone number, because all of this is public.",
  },
  fields: [
    {
      type: "row",
      fields: [
        line("name", 120, { label: "Full name", required: true, width: "50%", description: "As printed, in English or Bangla." }),
        line("affiliation", 200, { label: "Affiliation", width: "50%", description: "Optional. As it was at the time." }),
      ],
    },
  ],
};

const credit: Field[] = [
  authors,
  line("institution", 300, {
    label: "Institution",
    description: "Optional, also together with authors. Who published it or is responsible for it, for example the Economics Study Center. Put a comma between two.",
  }),
  {
    ...line("publishedIn", 300, { label: "Where it was published" }),
    access: inSections("publishedIn").access,
    admin: { condition: inSections("publishedIn").condition, description: "Optional. For example the journal with volume and pages, or the conference." },
  } as TextField,
  {
    name: "relatedSummit",
    label: "Related Summit",
    type: "relationship",
    relationTo: "summits",
    access: inSections("relatedSummit").access,
    admin: { condition: inSections("relatedSummit").condition, description: "Optional. The Summit at which it was launched or presented. Visitors see the link once that Summit is published." },
  },
];

const PRIVATE = "Only visible here, never on the website.";
const notes: Field[] = [
  { ...paragraphs("source", 1000, { label: "Where this entry comes from" }), access: { read: signedInField }, admin: { description: `Who sent the file, or where it was found. ${PRIVATE}` } } as TextareaField,
  { ...paragraphs("notes", 3000, { label: "Editorial notes" }), access: { read: signedInField }, admin: { description: `For example what is uncertain, or whom to ask. ${PRIVATE}` } } as TextareaField,
  {
    name: "linkChecked",
    label: "Link last checked on",
    type: "date",
    access: { read: signedInField },
    validate: (value: unknown) => !value || notInTheFuture(value),
    admin: { condition: (data) => Boolean(data?.link), date: calendar, description: `Open the link yourself about once a year, and enter the day. ${PRIVATE}` },
  },
];

/** "Author 2", for a message that is read far from the field itself. */
const labelOf = (path: string) =>
  path.startsWith("authors.") ? `Author ${Number(path.split(".")[1]) + 1}` : ({ title: "Title", summary: "Short description", abstract: "Abstract", institution: "Institution", publishedIn: "Where it was published" } as Record<string, string>)[path] ?? "Licence";

const RIGHTS_CHANGED = "Restored as a draft, not published: the answer about the rights to the PDF has changed since that version. Check it under “File & link”, then publish.";
/** Somebody has decided about the rights since then. Bringing back the PDF and the old answer in one step would undo that unseen. */
const rightsHeld = (version: Partial<Resource>, latest: Partial<Resource>) => Boolean(version.pdf) && rightsDiffer(version, latest);

/** The answer about the rights is private, so visitors' own reading cannot tell whether the licence still applies. */
const hideOldLicence: CollectionBeforeReadHook = ({ doc, req }) => (req.user || showsLicence(doc.rights) ? doc : { ...doc, licence: undefined });

/** What only the whole entry can tell. The rights to a PDF are asked for at every save, the rest when it is published. */
const checkResource: CollectionBeforeChangeHook = ({ collection, data, originalDoc, req }) => {
  const whole = { ...originalDoc, ...data } as Resource;
  if (data._status === "published") {
    // Usually known before (see `holdRestore`). This is for an answer that changes at the same moment.
    if (req.context.isRestoringVersion && rightsHeld(whole, originalDoc)) throw refusal(collection.slug, [{ path: "rights", label: "Rights", message: RIGHTS_CHANGED }], req);
    const { abstract, authors, institution, licence, publishedIn, section, summary, title } = whole;
    const shown = { title, summary, institution, authors, licence, ...(sectionHas(section, "abstract") && { abstract }), ...(sectionHas(section, "publishedIn") && { publishedIn }) };
    const reasons: Reason[] = [
      ...(whole.incomplete ? [{ path: "incomplete", label: "Incomplete entry", message: INCOMPLETE }] : []),
      ...missingFromResource(whole).map(({ label, message, path }) => ({ label, message, path })),
      ...contactDetailsIn(shown).map(({ detail, path }) => ({ path, label: labelOf(path), message: `This contains ${detail}. It would be public.` })),
    ];
    for (const path of studentNumbersIn({ authors: authors?.map(({ affiliation, name }) => ({ affiliation, name })) })) {
      if (!reasons.some((reason) => reason.path === path)) reasons.push({ path, label: labelOf(path), message: "This contains a number that may be a student ID. It would be public." });
    }
    if (reasons.length) throw refusal(collection.slug, reasons, req);
  } else if (whole.pdf && !whole.deletedAt && !rightsConfirmed(whole.rights)) {
    throw refusal(collection.slug, [{ path: "rights", label: "Rights", message: RIGHTS_NEEDED }], req);
  }
  return data;
};

const idOf = (value: Resource["pdf"]) => (value && typeof value === "object" ? value.id : value);
const twice = (noun: string) => ({
  exists: (title: string) => `Another resource already has this ${noun}: ${title}. Open that one instead`,
  inTrash: `A resource in the trash has this ${noun}. Restore it there, or delete it permanently`,
});
const onlyOnce: OnlyOnce<Resource>[] = [
  { key: ({ pdf }) => (idOf(pdf) ? `pdf ${idOf(pdf)}` : undefined), label: "PDF", path: "pdf", ...twice("PDF") },
  {
    key: ({ link }) => {
      const key = linkKey(link);
      return key && `link ${key}`;
    },
    label: "Link",
    path: "link",
    ...twice("link"),
  },
];
const BUSY = "Another resource with the same address, PDF or link is being saved. Please try again in a moment.";

/** When two people enter the same thing at once, the database refuses the second. This says so in words. */
const explain: AfterErrorHook = ({ error }) => {
  const unique = error instanceof ValidationError && error.data?.errors?.some(({ message, path }) => path === "taken" || (path === "slug" && /unique/i.test(message)));
  return isTaken(error) || unique ? { response: { errors: [{ message: BUSY }] }, status: 409 } : undefined;
};

export const Resources = publishable({
  slug: "resources",
  labels: { singular: "Resource", plural: "Resources" },
  admin: {
    group: "Content",
    description: "What visitors find under Study Resources, Research and Digital Library. One entry for each. Volumes of BSDED and Ceteris Paribus stay under Publications.",
    useAsTitle: "title",
    defaultColumns: ["title", "section", "type", "opens", "incomplete", "language", "_status", "updatedAt"],
    listSearchableFields: ["title", "summary", "authors.name", "institution", "slug"],
    preview: (doc) => (doc.id ? previewUrl("resources", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultPopulate: { section: true, slug: true, title: true },
  defaultSort: "-updatedAt",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  endpoints: [lookAlikes],
  hooks: {
    beforeValidate: [manageSlug(page, { refuseTaken: true })],
    beforeChange: [checkResource, keepApart("resources", onlyOnce, BUSY)],
    beforeRead: [hideOldLicence],
    afterError: [explain],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Resource", description: "What it is.", fields: what },
        { label: "File & link", description: "What visitors open: a PDF, a link, or both.", fields: file },
        { label: "Authors & source", description: "Who made it.", fields: credit },
        { label: "Private notes", description: "For you and later editors. Visitors never see this.", fields: notes },
      ],
    },
    {
      name: "place",
      type: "ui",
      admin: { position: "sidebar", components: { Field: "/admin/fields/resource-fields#ResourcePlace" }, disableListColumn: true },
    },
    { name: "opens", label: "Opens", type: "ui", admin: { components: { Cell: "/admin/fields/publication-cells#ReadingCell", Field: "/admin/fields/nothing#Nothing" } } },
    ...incompleteFields(
      "entry",
      "For an entry of which something is lost or not known yet. It stays a private draft until you remove this mark.",
      "The PDF itself. Ask the committee of 2018",
    ),
    {
      name: "featured",
      label: "Show first",
      type: "checkbox",
      defaultValue: false,
      index: true,
      admin: { position: "sidebar", description: "Puts it at the top of its page, before the others." },
    },
    slugField(page),
    takenField,
    assetClaimField,
  ],
}, {
  exactRestore: true,
  holdRestore: (version, latest) => (rightsHeld(version as Partial<Resource>, latest as Partial<Resource>) ? RIGHTS_CHANGED : undefined),
});
