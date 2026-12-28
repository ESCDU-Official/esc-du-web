/** Rules of the ESC Blog that the CMS, the website's server and the browser share. */

/**
 * Optional subjects of an article. The first five are the disciplines of the
 * Book Archive. The old blog had none, so an article only has one when an
 * editor chose it. Rename a label freely; a key that articles use must stay.
 */
export const blogTopics = {
  microeconomics: "Microeconomics",
  macroeconomics: "Macroeconomics",
  "development-economics": "Development Economics",
  "behavioral-economics": "Behavioral Economics",
  "political-economy": "Political Economy",
  "finance-and-banking": "Finance & Banking",
  "trade-and-industry": "Trade & Industry",
  "environment-and-climate": "Environment & Climate",
  "economic-thought": "Economic Thought",
} as const;
export type BlogTopic = keyof typeof blogTopics;

/** How many articles the list shows at first, besides the lead, and how many "Show more" adds. */
export const BLOG_PAGE = 10;

/** Publishing makes new files public in one database transaction, which MongoDB ends after 60 seconds. See ALBUM_LIMIT. */
export const ARTICLE_FILE_LIMIT = 40;

type Node = { type?: string; text?: unknown; fields?: Record<string, unknown>; children?: unknown };
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null;

/** Every part of a formatted text, in reading order. */
export function* nodesIn(node: unknown): Generator<Node> {
  if (!isNode(node)) return;
  yield node;
  if (Array.isArray(node.children)) for (const child of node.children) yield* nodesIn(child);
}
const rootOf = (body: unknown) => (isNode(body) ? (body as { root?: unknown }).root : undefined);

const INLINE = new Set(["text", "link", "autolink", "inlineBlock"]);
/** The words of a formatted text, without its notes. */
export function articleText(body: unknown) {
  let text = "";
  for (const node of nodesIn(rootOf(body))) {
    if (typeof node.text === "string") text += node.text;
    else if (!INLINE.has(node.type ?? "")) text += "\n";
  }
  return text.trim();
}

const PACE = { en: 220, bn: 180 };
/** Minutes to read a text. Each word counts at the pace of its own script, so mixed articles come out right. Nothing without words. */
export function readingMinutes(body: unknown) {
  const words = articleText(body).split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  const bangla = words.filter((word) => /[\u0980-\u09ff]/.test(word)).length;
  return Math.ceil(bangla / PACE.bn + (words.length - bangla) / PACE.en);
}

/** The notes of an article, in the order in which the text calls them. Their numbers are their places in this list. */
export const notesIn = (body: unknown) =>
  [...nodesIn(rootOf(body))].filter((node) => node.type === "inlineBlock" && node.fields?.blockType === "note");
/** The numbers of the references that the text cites. */
export const citationsIn = (body: unknown) =>
  [...nodesIn(rootOf(body))].flatMap((node) =>
    node.type === "inlineBlock" && node.fields?.blockType === "citation" ? [Number(node.fields.reference)] : [],
  );

/** "article-2021-08-08": what a Bangla title leaves when nobody typed an address. It says nothing, and would be permanent. */
export const isMeaninglessAddress = (slug: unknown) => /^article-\d{4}-\d{2}-\d{2}(-\d+)?$/.test(String(slug ?? ""));

type Unfinished = {
  authors?: { name?: string | null }[] | null;
  /** 0 while there is no text. */
  minutes?: number | null;
  publicationDate?: string | null;
  slug?: string | null;
  summary?: string | null;
  title?: string | null;
};
/** What publishing still asks for. */
export function missingFromArticle(article: Unfinished) {
  const has = {
    title: article.title?.trim(),
    summary: article.summary?.trim(),
    text: article.minutes,
    "publication date": article.publicationDate,
    authors: article.authors?.length,
    "every author’s name": !article.authors?.length || article.authors.every(({ name }) => name?.trim()),
    "a page address in English": !isMeaninglessAddress(article.slug),
  };
  return Object.entries(has).flatMap(([name, value]) => (value ? [] : [name]));
}

const DIGITS = "০১২৩৪৫৬৭৮৯";
/**
 * The form in which search compares texts: without capitals, accents, repeated
 * spaces or invisible joiners. Bangla letters that can be typed in two ways, such
 * as য়, become the same, and so do Bangla and English digits.
 */
export const searchForm = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u200b-\u200d\ufeff]/g, "")
    .replace(/[০-৯]/g, (digit) => String(DIGITS.indexOf(digit)))
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** What is wrong when the text cites a reference that is not in the list, which the editor finds in `place`. */
export function citationProblem(body: unknown, listed: number, place = "under References & documents") {
  const cited = Math.max(0, ...citationsIn(body));
  return cited > listed ? `The text cites reference ${cited}, but ${listed === 1 ? "only one is" : `${listed || "none"} are`} listed ${place}` : undefined;
}
