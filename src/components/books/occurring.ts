import type { SiteBook } from "@/lib/cms/queries";

const distinct = (values: (string | undefined)[]) => [...new Set(values)].flatMap((value) => value ?? []);

/** What there is to choose from among these books. */
export const occurringIn = (books: SiteBook[]) => ({
  disciplines: distinct(books.flatMap(({ disciplines }) => disciplines)),
  languages: distinct(books.map(({ language }) => language)),
  levels: distinct(books.map(({ level }) => level)),
});
