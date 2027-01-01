import { dhakaDay } from "../lib/event-times";

/** Rules of the ESC Book Archive that the CMS, the website's server and the browser share. */

/** The disciplines. Each is a page at /book-archive/…, so a key must stay. */
export const disciplines = {
  microeconomics: "Microeconomics",
  macroeconomics: "Macroeconomics",
  "development-economics": "Development Economics",
  "behavioral-economics": "Behavioral Economics",
  "political-economy": "Political Economy",
} as const;
export type Discipline = keyof typeof disciplines;
export const disciplineKeys = Object.keys(disciplines) as Discipline[];
export const isDiscipline = (value: unknown): value is Discipline => typeof value === "string" && Object.hasOwn(disciplines, value);

export const ARCHIVE = "/book-archive";
/** All disciplines of a book, the main one first. */
export const disciplinesOf = ({ discipline, otherDisciplines }: { discipline?: unknown; otherDisciplines?: unknown }) =>
  [...new Set([discipline, ...(Array.isArray(otherDisciplines) ? otherDisciplines : [])])].filter(isDiscipline);

/** For whom a book is. */
export const readingLevels = {
  beginner: { label: "For beginners", about: "No economics needed" },
  intermediate: { label: "Some economics needed", about: "After a first course" },
  advanced: { label: "Advanced", about: "For students of the subject and researchers" },
} as const;
export type ReadingLevel = keyof typeof readingLevels;

export const contributorRoles = { editor: "Editor", translator: "Translator" } as const;
export type ContributorRole = keyof typeof contributorRoles;

/** Kinds of places where a book can be found. */
export const placeKinds = {
  shop: { label: "Bookshop", heading: "To buy" },
  library: { label: "Library", heading: "To borrow" },
  publisher: { label: "Publisher", heading: "From the publisher" },
  read: { label: "Free to read, with the consent of the owner", heading: "To read online" },
} as const;
export type PlaceKind = keyof typeof placeKinds;

/** A book has a page of its own, outside the disciplines, because it can belong to several. */
export const bookAddress = (slug: unknown) => (typeof slug === "string" && slug ? `${ARCHIVE}/books/${slug}` : undefined);
export const isBookSlug = (value: unknown): value is string => typeof value === "string" && value.length <= 120 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
/** "book-2020": what a Bangla title leaves when nobody typed an address. It says nothing, and would be permanent. */
const isMeaningless = (slug: unknown) => /^book-\d{4}(-\d{2}-\d{2})?(-\d+)?$/.test(String(slug ?? ""));

/** How many books a list shows at first, and how many "Show more" adds. */
export const BOOK_PAGE = 20;
/** Up to this many books, the page carries all of them, so that searching loads nothing. */
export const BOOKS_IN_PAGE = 60;

// ——— ISBN ———

const plainIsbn = (value: string) => value.replace(/[\s\u2010-\u2015-]/g, "").toUpperCase();
const sum = (digits: string, weight: (i: number) => number) => [...digits].reduce((total, digit, i) => total + (digit === "X" ? 10 : Number(digit)) * weight(i), 0);
const checkDigit13 = (first12: string) => String((10 - (sum(first12, (i) => (i % 2 ? 3 : 1)) % 10)) % 10);
/** The 13 digits that stand for an ISBN in either form, or nothing if it has a mistake. */
export function isbnKey(value: unknown): string | undefined {
  const isbn = plainIsbn(typeof value === "string" ? value : "");
  if (/^97[89]\d{10}$/.test(isbn)) return checkDigit13(isbn.slice(0, 12)) === isbn[12] ? isbn : undefined;
  if (!/^\d{9}[\dX]$/.test(isbn) || sum(isbn, (i) => 10 - i) % 11) return undefined;
  const first12 = `978${isbn.slice(0, 9)}`;
  return first12 + checkDigit13(first12);
}

// ——— Prices ———

/** A price is shown for this many days after somebody checked it. */
export const PRICE_DAYS = 90;
const DAY_MS = 86_400_000;
const DHAKA_MS = 6 * 60 * 60_000;

/** The moment from which a price is no longer shown: midnight in Dhaka, after the 90th day. */
export function priceEnds(checked: string | null | undefined): number | undefined {
  const day = dhakaDay(checked);
  return day ? Date.parse(`${day}T00:00:00Z`) - DHAKA_MS + (PRICE_DAYS + 1) * DAY_MS : undefined;
}
export const priceShows = (checked: string | null | undefined, now = Date.now()) => now < (priceEnds(checked) ?? 0);

/** "BDT 250 – 1,700", or nothing without a price. */
export function priceLabel(from: number | null | undefined, to: number | null | undefined) {
  if (!from) return undefined;
  const amount = (value: number) => value.toLocaleString("en-US");
  return `BDT ${amount(from)}${to && to !== from ? ` – ${amount(to)}` : ""}`;
}

// ——— What a book needs ———

type Unfinished = {
  authors?: { name?: string | null }[] | null;
  contributors?: { name?: string | null; role?: string | null }[] | null;
  discipline?: string | null;
  priceChecked?: string | null;
  priceFrom?: number | null;
  priceTo?: number | null;
  slug?: string | null;
  synopsis?: string | null;
  title?: string | null;
};
type Lack = { path: string; label: string; name: string; message: string };

/** What publishing still asks for. `name` is for a list, `message` for the field itself. */
export function missingFromBook({ authors, contributors, discipline, priceChecked, priceFrom, priceTo, slug, synopsis, title }: Unfinished): Lack[] {
  const lacks: Lack[] = [];
  const need = (has: unknown, path: string, label: string, name: string, message: string) => {
    if (!has) lacks.push({ path, label, name, message });
  };
  need(title?.trim(), "title", "Title", "title", "Enter the title");
  need(
    authors?.some(({ name }) => name?.trim()) || contributors?.some(({ name, role }) => name?.trim() && role === "editor"),
    "authors",
    "Authors",
    "author or editor",
    "Add the author, or the editor of a collection",
  );
  need(isDiscipline(discipline), "discipline", "Main discipline", "main discipline", "Choose the discipline under which visitors look first");
  need(synopsis?.trim(), "synopsis", "Synopsis", "synopsis", "Say what the book is about");
  if (priceFrom || priceTo) {
    need(priceFrom, "priceFrom", "Price from", "lower price", "Enter the lower price as well, or only this one");
    need(priceChecked, "priceChecked", "Price checked on", "day on which the price was checked", "Enter the day on which the price was checked. An old price belongs in the private notes");
  }
  if (title?.trim()) need(!isMeaningless(slug), "slug", "Page address", "page address in English", "Type a short address in English, such as poor-economics. It becomes permanent when this is published");
  return lacks;
}
