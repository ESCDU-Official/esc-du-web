/** Kept apart from the CMS so that the website and the admin share one list. */

/**
 * The Center's publications. Each has its own colour on the website, so a new
 * one is added here. The key is part of every issue's address.
 */
export const publicationSeries = {
  "ceteris-paribus": {
    name: "Ceteris Paribus",
    short: "Ceteris Paribus",
    kind: "Magazine",
    tone: "forest",
    // From the About page of the former website.
    about: "The Center’s annual magazine of analytical essays on issues relevant to the social sciences.",
  },
  bsded: {
    name: "Bangladesh Students’ Digest on Economics and Development",
    short: "BSDED",
    kind: "Research Journal",
    tone: "charcoal",
    about: "The Center’s annual journal of student research on economics, development and the social sciences.",
  },
} as const;

export type SeriesKey = keyof typeof publicationSeries;
export type SeriesTone = (typeof publicationSeries)[SeriesKey]["tone"];
export const seriesKeys = Object.keys(publicationSeries) as SeriesKey[];
export const isSeries = (value: unknown): value is SeriesKey => typeof value === "string" && Object.hasOwn(publicationSeries, value);

export const contentLanguages = { en: "English", bn: "Bangla", mixed: "English and Bangla" } as const;

export const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

export const isMonth = (value: unknown) => Boolean(months[Number(value) - 1]);

type Dated = { year?: number | null; month?: string | number | null };
type Numbered = { series?: unknown; volume?: number | null; theme?: string | null };

/** "April 2025", "2025", or nothing while the year is not known. */
export const issueDate = ({ month, year }: Dated) =>
  year ? [months[Number(month) - 1], year].filter(Boolean).join(" ") : undefined;

/** "BSDED, Volume 6" or "Ceteris Paribus, Volume 5: Defining the Decade Ahead". */
export function issueTitle({ series, theme, volume }: Numbered) {
  if (!isSeries(series) || !volume) return undefined;
  return `${publicationSeries[series].short}, Volume ${volume}${theme?.trim() ? `: ${theme.trim()}` : ""}`;
}

/** "12-25" → "pp. 12–25", "7" → "p. 7". */
export const pagesLabel = (pages: string) => `${/[-–,]/.test(pages) ? "pp." : "p."} ${pages.replace(/\s*-\s*/g, "–")}`;

/** The address of an issue under /publications: "bsded/volume-6". */
export const issueAddress = ({ series, volume }: Numbered) => (isSeries(series) && volume ? `${series}/volume-${volume}` : undefined);

/** A PDF above this size takes long to open on a phone. Only a hint: it can still be published. */
export const LARGE_PDF_MB = 15;

type Record = Dated &
  Numbered & {
    articles?: unknown;
    cover?: unknown;
    historical?: boolean | null;
    pdf?: unknown;
    readingLink?: string | null;
    summary?: string | null;
  };

/** What an issue still lacks. `needed` stops a new issue from being published; the rest is only a reminder. */
export function missingFromIssue(issue: Record) {
  const has = {
    series: isSeries(issue.series),
    volume: issue.volume,
    year: issue.year,
    cover: issue.cover,
    summary: issue.summary?.trim(),
    "PDF or reading link": issue.pdf || issue.readingLink?.trim(),
  };
  const missing = Object.entries(has).flatMap(([name, value]) => (value ? [] : [name]));
  const always = missing.filter((name) => name === "series" || name === "volume");
  const needed = issue.historical ? always : missing;
  const articles = Array.isArray(issue.articles) ? issue.articles.length : Number(issue.articles) || 0;
  return { needed, optional: [...missing.filter((name) => !needed.includes(name)), ...(articles ? [] : ["article list"])] };
}
