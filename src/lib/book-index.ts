import type { SiteBook } from "@/lib/cms/queries";

/*
 * The whole archive, in the browser. It is read once, when a visitor first
 * needs more than the page holds, and then kept while they move around the
 * website, so that Back finds the same shelves at once.
 */

const FRESH_MS = 5 * 60_000;
let stored: { at: number; books: SiteBook[] } | null = null;
let pending: Promise<SiteBook[]> | null = null;

export const knownBooks = () => stored?.books;

export function loadBooks(): Promise<SiteBook[]> {
  if (stored && Date.now() - stored.at < FRESH_MS) return Promise.resolve(stored.books);
  pending ??= fetch("/book-archive/index.json", { cache: "no-cache" })
    .then(async (response) => {
      if (!response.ok) throw new Error(`The list of books answered ${response.status}`);
      const books = (await response.json()) as SiteBook[];
      stored = { at: Date.now(), books };
      return books;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}
