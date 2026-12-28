/** Rules of the Monthly Digest that the CMS, the website's server and the browser share. */
import { isMonth, months } from "./publications";
import { videoId } from "./video";

/**
 * What an edition covers. One month can have one of each: in 2019 the
 * Bangladesh and the World economy had editions of their own. The key is part
 * of the address, and the Bangla names are those of the old editions.
 */
export const digestEditions = {
  general: { label: "General" },
  bangladesh: { label: "Bangladesh", bn: "বাংলাদেশের অর্থনীতি" },
  world: { label: "World", bn: "আন্তর্জাতিক অর্থনীতি" },
} as const satisfies Record<string, { label: string; bn?: string }>;
export type EditionKey = keyof typeof digestEditions;
export const editionKeys = Object.keys(digestEditions) as EditionKey[];
export const isEdition = (value: unknown): value is EditionKey => typeof value === "string" && Object.hasOwn(digestEditions, value);

const monthsInBangla = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const inBangla = (n: number) => String(n).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

/** How many editions the archive shows at first, rounded up to whole years, and how many more each time. */
export const DIGEST_PAGE = 12;

type Named = { customTitle?: string | null; edition?: unknown; language?: unknown; month?: string | number | null; year?: number | null };
const isDated = ({ month, year }: Named) => Boolean(year) && isMonth(month);

/** "2022-04", or "2019-02-world". Nothing while the month, the year or the edition is not known. */
export const editionAddress = (named: Named) =>
  isDated(named) && isEdition(named.edition)
    ? `${named.year}-${String(named.month).padStart(2, "0")}${named.edition === "general" ? "" : `-${named.edition}`}`
    : undefined;

/** The name an edition gets when it has none of its own: "Monthly Digest: World, April 2019", in Bangla for a Bangla edition. */
export function defaultTitle(named: Named) {
  if (!isDated(named) || !isEdition(named.edition)) return undefined;
  const i = Number(named.month) - 1;
  const about: { label: string; bn?: string } = digestEditions[named.edition];
  return named.language === "bn"
    ? `মাসিক ডাইজেস্ট${about.bn ? `: ${about.bn}` : ""}, ${monthsInBangla[i]} ${inBangla(named.year!)}`
    : `Monthly Digest${named.edition === "general" ? "" : `: ${about.label}`}, ${months[i]} ${named.year}`;
}

export const editionTitle = (named: Named) => named.customTitle?.trim() || defaultTitle(named);

/** A digest looks back at its month, so there is none of a month that has not begun in Dhaka. */
export function isFutureMonth(month: unknown, year: unknown) {
  const now = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7);
  return `${year}-${String(month).padStart(2, "0")}` > now;
}

type Sources = {
  pdf?: unknown;
  readingLink?: string | null;
  video?: string | null;
  /** Articles that have a text. */
  written?: number | null;
};
/** What there is to watch or read. An introduction, a list of names or an empty article is not enough. */
export const sourcesOf = ({ pdf, readingLink, video, written }: Sources) => [
  ...(videoId(video) ? ["video"] : []),
  ...(pdf ? ["PDF"] : []),
  ...(readingLink?.trim() ? ["reading link"] : []),
  ...(written ? [written === 1 ? "1 article" : `${written} articles`] : []),
];

/** What publishing still asks for. */
export function missingFromEdition(edition: Named & Sources) {
  const has = {
    month: isMonth(edition.month),
    year: edition.year,
    "edition type": isEdition(edition.edition),
    language: edition.language,
    "a video, a PDF, a reading link or an article with text": sourcesOf(edition).length,
  };
  return Object.entries(has).flatMap(([name, value]) => (value ? [] : [name]));
}

/** For search engines, when an edition has no introduction. Says only what is there. */
export function editionDescription(edition: Named & Sources) {
  const title = editionTitle({ ...edition, customTitle: undefined, language: "en" });
  const parts = sourcesOf(edition).map((name) => (/^\d/.test(name) ? name : `a ${name}`));
  const last = parts.pop();
  return title && `${title}, from the Economics Study Center, University of Dhaka${last ? `, with ${parts.length ? `${parts.join(", ")} and ` : ""}${last}` : ""}.`;
}

/** The single names in "A, B and C". Also for lists copied from an old page. */
export const namesIn = (list: string | null | undefined) =>
  (list ?? "")
    .split(/\s*[,;]\s*|\s+(?:and|ও)\s+/)
    .map((name) => name.trim())
    .filter(Boolean);
