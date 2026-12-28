import type { ArticleSummary } from "@/lib/cms/queries";

/*
 * The list of all articles, in the browser. It is read once, when a visitor
 * first searches, filters or asks for more, and then kept while they move
 * around the website, so that Back finds the same list at once.
 */

const FRESH_MS = 5 * 60_000;
let stored: { articles: ArticleSummary[]; at: number } | null = null;
let pending: Promise<ArticleSummary[]> | null = null;
let lastSearch = "";

export const knownArticles = () => stored?.articles;

export function loadArticles(): Promise<ArticleSummary[]> {
  if (stored && Date.now() - stored.at < FRESH_MS) return Promise.resolve(stored.articles);
  pending ??= fetch("/blog/index.json", { cache: "no-cache" })
    .then(async (response) => {
      if (!response.ok) throw new Error(`The list of articles answered ${response.status}`);
      const articles = (await response.json()) as ArticleSummary[];
      stored = { articles, at: Date.now() };
      return articles;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** The search and filters last used, for the "Back to the Blog" links. */
export const rememberSearch = (search: string) => {
  lastSearch = search;
};
export const rememberedSearch = () => lastSearch;
