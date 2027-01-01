import { blogTopics } from "./blog";

/** Rules of Study Resources, Research and the Digital Library that the CMS, the website's server and the browser share. */

/** Kinds of resources. Rename a label freely; a key that entries use must stay. */
export const resourceTypes = {
  tutorial: "Tutorial",
  guide: "Guide",
  "lecture-notes": "Lecture notes",
  "reading-list": "Reading list",
  dataset: "Dataset",
  tool: "Tool",
  report: "Report",
  "working-paper": "Working paper",
  article: "Article",
  "conference-paper": "Conference paper",
  "policy-brief": "Policy brief",
  thesis: "Thesis",
  institutional: "Document of the Center",
  "event-document": "Programme or brochure of an event",
  booklet: "Booklet or magazine",
  archival: "Archival reading",
} as const;
export type ResourceType = keyof typeof resourceTypes;

/** The three pages. Each entry belongs to one of them. A new kind of resource is added above, and here where it fits. */
export const resourceSections = {
  study: {
    label: "Study Resources",
    path: "/resources",
    rule: "Helps people learn or do something. The Center’s own, or made by others.",
    types: ["tutorial", "guide", "lecture-notes", "reading-list", "dataset", "tool"],
  },
  research: {
    label: "Research",
    path: "/research",
    rule: "Research by the Center or its members.",
    types: ["report", "working-paper", "article", "conference-paper", "policy-brief", "thesis"],
  },
  library: {
    label: "Digital Library",
    path: "/digital-library",
    rule: "Other documents of the Center, and archival reading.",
    types: ["report", "institutional", "event-document", "booklet", "archival"],
  },
} as const satisfies Record<string, { label: string; path: string; rule: string; types: ResourceType[] }>;
export type ResourceSection = keyof typeof resourceSections;
export const isResourceSection = (value: unknown): value is ResourceSection => typeof value === "string" && Object.hasOwn(resourceSections, value);

export const typesOf = (section: unknown): readonly ResourceType[] => (isResourceSection(section) ? resourceSections[section].types : []);
export const typeFits = (section: unknown, type: unknown) => typesOf(section).includes(type as ResourceType);

/** What brings a visitor to Study Resources. Every type of that section has a place in one of these. */
export const studyPurposes = {
  learn: { label: "Learn a method", types: ["tutorial", "guide", "lecture-notes"] },
  read: { label: "Find what to read", types: ["reading-list"] },
  data: { label: "Find data", types: ["dataset"] },
  tools: { label: "Choose a tool", types: ["tool"] },
} as const satisfies Record<string, { label: string; types: ResourceType[] }>;
export type StudyPurpose = keyof typeof studyPurposes;
export const purposeKeys = Object.keys(studyPurposes) as StudyPurpose[];
export const purposeOf = (type: unknown) => purposeKeys.find((key) => (studyPurposes[key].types as readonly unknown[]).includes(type)) ?? "learn";

/** How many entries a list shows at first, and how many "Show more" adds. */
export const RESOURCE_PAGE = 25;
/** How many of each purpose Study Resources show at first. */
export const RESOURCE_PURPOSE = 6;
/** Up to this many entries, the page carries all of them, so that searching loads nothing. */
export const RESOURCES_IN_PAGE = 60;

/** The subjects of the Blog, which begin with the disciplines of the Book Archive, and one more. */
export const resourceSubjects = { ...blogTopics, "econometrics-and-data": "Econometrics & Data" } as const;
export type ResourceSubject = keyof typeof resourceSubjects;

/** Fields that only some sections have. The others are in all of them. */
const ONLY_IN = {
  abstract: ["research"],
  publishedIn: ["research"],
  relatedSummit: ["research"],
  cover: ["research", "library"],
} as const satisfies Record<string, ResourceSection[]>;
export type SectionField = keyof typeof ONLY_IN;
/** Whether a section shows a field. What was entered stays in the entry when its section changes, but only the editor sees it. */
export const sectionHas = (section: unknown, field: SectionField) => (ONLY_IN[field] as readonly unknown[]).includes(section);
const fieldNames: Record<SectionField, string> = { abstract: "abstract", publishedIn: "where it was published", relatedSummit: "related Summit", cover: "cover" };
/** Names of the fields that have content, but not in this section. */
export const keptAside = (section: unknown, has: (field: SectionField) => unknown) =>
  isResourceSection(section) ? (Object.keys(ONLY_IN) as SectionField[]).filter((field) => !sectionHas(section, field) && has(field)).map((field) => fieldNames[field]) : [];

/** Whether the Center may offer a copy of the file. */
export const rightsChoices = {
  own: { label: "Yes, it is the Center’s own work", confirms: true, note: "Only if the Center made it, and the authors agree that it is published. A file by a member or a guest usually belongs to that person." },
  permission: { label: "Yes, the owner has given permission", confirms: true, note: "Write below who gave it, and when. Keep the letter or the message." },
  open: { label: "Yes, it has an open licence", confirms: true, note: "For example Creative Commons. Enter the licence as it is printed in the document." },
  unknown: { label: "Not known yet", confirms: false, note: "Link to the original instead. A PDF can be added once somebody has confirmed the rights." },
} as const;
export type Rights = keyof typeof rightsChoices;
type RightsAnswer = { licence?: unknown; permissionRecord?: unknown; rights?: unknown };
/** Whether two versions of an entry say something else about the right to share its PDF. */
export const rightsDiffer = (one: RightsAnswer, other: RightsAnswer) => (["rights", "licence", "permissionRecord"] as const).some((name) => String(one[name] ?? "").trim() !== String(other[name] ?? "").trim());
/** A licence that was entered stays when the answer changes, but then it says nothing about the file. */
export const showsLicence = (rights: unknown) => rights === "open";
export const rightsConfirmed = (rights: unknown) => typeof rights === "string" && Object.hasOwn(rightsChoices, rights) && rightsChoices[rights as Rights].confirms;

/**
 * Where a resource is on the website. Research has a page for each item, the
 * other sections list everything on one page. The last part is unique among all
 * resources and never changes once it has been public. So an address under
 * /research always leads to its item, also after that has moved.
 */
export function resourceAddress({ section, slug }: { section?: unknown; slug?: unknown }) {
  if (!isResourceSection(section) || typeof slug !== "string" || !slug) return undefined;
  const { path } = resourceSections[section];
  return section === "research" ? `${path}/${slug}` : `${path}#item-${slug}`;
}

/** The part of an address that names a resource: "health-sector-report". */
export const isResourceSlug = (value: unknown): value is string => typeof value === "string" && value.length <= 120 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
/** The entry that "#item-health-sector-report" names. */
export const slugInFragment = (hash: string) => {
  const slug = hash.replace(/^#item-/, "");
  return hash.startsWith("#item-") && isResourceSlug(slug) ? slug : undefined;
};

/** "resource-2020": what a Bangla title leaves when nobody typed an address. It says nothing, and would be permanent. */
const isMeaningless = (slug: unknown) => /^resource-\d{4}(-\d{2}-\d{2})?(-\d+)?$/.test(String(slug ?? ""));

type Unfinished = {
  licence?: string | null;
  link?: string | null;
  pdf?: unknown;
  permissionRecord?: string | null;
  rights?: string | null;
  section?: string | null;
  slug?: string | null;
  summary?: string | null;
  title?: string | null;
  type?: string | null;
};
type Lack = { path: string; label: string; name: string; message: string };

/** What publishing still asks for. `name` is for a list, `message` for the field itself. */
export function missingFromResource(resource: Unfinished): Lack[] {
  const lacks: Lack[] = [];
  const need = (has: unknown, path: string, label: string, name: string, message: string) => {
    if (!has) lacks.push({ path, label, name, message });
  };
  const { licence, link, pdf, permissionRecord, rights, section, slug, summary, title, type } = resource;
  need(isResourceSection(section), "section", "Section", "section", "Choose the page that this belongs to");
  if (isResourceSection(section)) {
    const old = resourceTypes[type as ResourceType];
    need(typeFits(section, type), "type", "Type", "type", old ? `“${old}” is not a type of ${resourceSections[section].label}. Choose another` : "Choose what this is");
  }
  need(title?.trim(), "title", "Title", "title", "Enter the title");
  need(summary?.trim(), "summary", "Short description", "short description", "Say in one or two sentences what this is");
  need(pdf || link?.trim(), "link", "PDF or link", "PDF or link", "Add a PDF or a link, so that visitors can open this");
  if (pdf) {
    need(rightsConfirmed(rights), "rights", "Rights", "confirmed rights for the PDF", RIGHTS_NEEDED);
    if (rights === "permission") need(permissionRecord?.trim(), "permissionRecord", "Record of the permission", "record of the permission", "Write who gave permission, and when");
    if (rights === "open") need(licence?.trim(), "licence", "Licence", "licence", "Enter the licence, such as CC BY 4.0");
  }
  if (title?.trim()) need(!isMeaningless(slug), "slug", "Page address", "page address in English", "Type a short address in English, such as health-sector-report. It becomes permanent when this is published");
  return lacks;
}

export const RIGHTS_NEEDED = "A PDF can only be added once it is confirmed that the Center may share it. Remove the PDF, or answer the question about the rights";

// ——— Titles that are almost the same ———

/** The letters and digits of a title, in one form for both scripts, with single spaces. */
const plainTitle = (title: string) =>
  title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']s\b/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
function pairsOf(text: string) {
  const pairs = new Map<string, number>();
  for (const word of text.split(" ")) {
    const letters = ` ${word} `;
    for (let i = 0; i < letters.length - 1; i++) {
      const pair = letters.slice(i, i + 2);
      pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
    }
  }
  return pairs;
}
const size = (pairs: Map<string, number>) => [...pairs.values()].reduce((sum, n) => sum + n, 0);

/** From 0 to 1, by the pairs of letters that two titles share. */
export function likeness(one: string, other: string) {
  const [a, b] = [pairsOf(plainTitle(one)), pairsOf(plainTitle(other))];
  const total = size(a) + size(b);
  if (!plainTitle(one) || !plainTitle(other)) return 0;
  let shared = 0;
  for (const [pair, n] of a) shared += Math.min(n, b.get(pair) ?? 0);
  return (2 * shared) / total;
}
/** From here on the editor asks whether two entries are the same. It never refuses for this. */
export const ALIKE = 0.75;
