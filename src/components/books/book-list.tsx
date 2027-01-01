"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Choice } from "@/components/ui/choice";
import { searchForm } from "@/content/blog";
import { ARCHIVE, BOOK_PAGE as PAGE, contributorRoles, disciplines, readingLevels, type Discipline } from "@/content/books";
import { contentLanguages } from "@/content/publications";
import type { SiteBook } from "@/lib/cms/queries";
import { knownBooks, loadBooks } from "@/lib/book-index";
import { rememberSearch } from "@/lib/last-search";
import { useAddressSearch } from "@/lib/use-address-search";
import { Shelf } from "./shelf";

/** With fewer books than this, everything is in view and there is nothing to search. */
const ENOUGH_TO_SEARCH = 8;
const NAMES = ["q", "discipline", "level", "language"] as const;
type Filters = Record<(typeof NAMES)[number], string | null>;
const NONE: Filters = { q: null, discipline: null, level: null, language: null };

const levels = Object.fromEntries(Object.entries(readingLevels).map(([key, { label }]) => [key, label]));
const quiet = "text-sm font-medium text-forest underline underline-offset-4";

function matches(book: SiteBook, { discipline, language, level }: Filters, words: string[]) {
  if (discipline && !(book.disciplines as string[]).includes(discipline)) return false;
  if (level && book.level !== level) return false;
  if (language && book.language !== language) return false;
  if (!words.length) return true;
  const text = searchForm([book.title, ...book.authors, ...book.contributors.map(({ name, role }) => `${name} ${contributorRoles[role]}`), book.edition].filter(Boolean).join(" "));
  return words.every((word) => text.includes(word));
}

/** The shelves of the archive, or of one discipline, with their search. What was chosen is kept in the page's address. */
export function BookList({
  discipline,
  first,
  occurring,
  total,
}: {
  discipline?: Discipline;
  /** Every book, or those that are shown at first. */
  first: SiteBook[];
  /** What occurs among all of them, so that nothing is offered without a choice. */
  occurring: Record<"disciplines" | "languages" | "levels", string[]>;
  total: number;
}) {
  const path = discipline ? `${ARCHIVE}/${discipline}` : ARCHIVE;
  // What is being typed. It goes into the address after a short pause.
  const [typed, setTyped] = useState<string | null>(null);
  const [address, replace] = useAddressSearch(() => setTyped(null));
  const [loaded, setLoaded] = useState(knownBooks);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const searchable = total >= ENOUGH_TO_SEARCH;
  const one = (list: string[], key: (typeof NAMES)[number]) => {
    const value = address.get(key);
    return searchable && list.length > 1 && value && list.includes(value) ? value : null;
  };
  const filters: Filters = {
    q: (searchable && (address.get("q") ?? "").slice(0, 100)) || null,
    discipline: discipline ? null : one(occurring.disciplines, "discipline"),
    level: one(occurring.levels, "level"),
    language: one(occurring.languages, "language"),
  };
  const shown = Math.max(PAGE, Number(address.get("show")) || 0);
  const words = searchForm(filters.q ?? "").split(" ").filter(Boolean);
  const filtered = NAMES.some((key) => (key === "q" ? words.length : filters[key]));

  const whole = first.length === total;
  const list = whole ? first : loaded?.filter(({ disciplines: own }) => !discipline || own.includes(discipline));
  const wanted = !whole && (filtered || shown > PAGE);
  useEffect(() => {
    if (!wanted) return;
    let open = true;
    loadBooks().then(
      (all) => {
        if (!open) return;
        setLoaded(all);
        setFailed(false);
      },
      () => open && setFailed(true),
    );
    return () => {
      open = false;
    };
  }, [attempt, wanted]);

  useEffect(() => rememberSearch(path), [path]);
  const go = (next: Filters, show = PAGE) => {
    const search = new URLSearchParams(NAMES.flatMap((key) => (next[key] ? [[key, next[key]]] : [])));
    if (show > PAGE) search.set("show", String(show));
    replace(search);
    rememberSearch(path);
  };
  const search = (text: string) => {
    if (text.trim() !== (filters.q ?? "")) go({ ...filters, q: text.trim() });
  };
  useEffect(() => {
    if (typed === null) return;
    const pause = setTimeout(() => search(typed), 250);
    return () => clearTimeout(pause);
    // Only a change of the text starts the pause again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);
  const choose = (change: Partial<Filters>) => go({ ...filters, ...(typed !== null && { q: typed.trim() }), ...change });
  const clear = () => {
    setTyped(null);
    go(NONE);
  };

  const matching = filtered ? list?.filter((book) => matches(book, filters, words)) : (list ?? first);
  const count = filtered ? (matching?.length ?? 0) : total;
  const books = matching?.slice(0, shown) ?? [];
  const waiting = wanted && !list && !failed;
  const options = (labels: Record<string, string>, keys: string[]) => Object.keys(labels).filter((key) => keys.includes(key)).map((value) => ({ value, label: labels[value] }));

  return (
    <section aria-labelledby="list-title" aria-busy={waiting || undefined}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="list-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
          {filtered ? "Results" : discipline ? "On this shelf" : "All books"}
        </h2>
        <p role="status" className="text-sm text-charcoal/70">
          {waiting ? "Searching …" : filtered && !list ? "" : count === 1 ? "1 book" : `${count} books`}
        </p>
      </div>

      {searchable && (
        <form
          role="search"
          aria-label={discipline ? disciplines[discipline] : "Book Archive"}
          onSubmit={(event) => {
            event.preventDefault();
            if (typed !== null) search(typed);
          }}
          onFocus={() => {
            if (!whole) loadBooks().then(setLoaded, () => {});
          }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          <label className="relative w-full lg:mr-3 lg:w-96">
            <span className="sr-only">Search by title or author</span>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1 size-5 -translate-y-1/2 text-forest" />
            <input
              type="search"
              value={typed ?? filters.q ?? ""}
              maxLength={100}
              onChange={(event) => setTyped(event.target.value)}
              onBlur={() => typed !== null && search(typed)}
              placeholder="Title or author"
              className="w-full appearance-none rounded-none border-b border-charcoal/45 bg-transparent py-3 pr-2 pl-10 text-lg transition-colors duration-300 placeholder:text-charcoal/70 focus:border-forest focus-visible:shadow-[0_1px_0_0_var(--color-forest)] focus-visible:outline-none"
            />
          </label>
          {!discipline && occurring.disciplines.length > 1 && <Choice label="Discipline" all="All disciplines" value={filters.discipline} options={options(disciplines, occurring.disciplines)} onChange={(value) => choose({ discipline: value })} />}
          {occurring.levels.length > 1 && <Choice label="Reading level" all="All levels" value={filters.level} options={options(levels, occurring.levels)} onChange={(level) => choose({ level })} />}
          {occurring.languages.length > 1 && <Choice label="Language" all="All languages" value={filters.language} options={options(contentLanguages, occurring.languages)} onChange={(language) => choose({ language })} />}
          {filtered && (
            <button type="button" onClick={clear} className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-medium text-charcoal underline decoration-charcoal/30 underline-offset-4 hover:text-forest">
              <X aria-hidden="true" className="size-4" />
              Clear
            </button>
          )}
        </form>
      )}

      {failed && !list && (
        <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
          <p>The books could not be loaded. Check your connection.</p>
          <button type="button" onClick={() => setAttempt(attempt + 1)} className={`mt-3 ${quiet}`}>
            Try again
          </button>
        </div>
      )}
      {filtered && list && !count && (
        <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
          <p className="font-medium">No book matches this.</p>
          <p className="mt-1 leading-relaxed text-charcoal/75">Try fewer words or another spelling. The search looks at titles and names.</p>
          <button type="button" onClick={clear} className={`mt-3 ${quiet}`}>
            Show every book
          </button>
        </div>
      )}

      {books.length > 0 && (
        <div className="mt-12">
          <Shelf books={books} />
        </div>
      )}
      {count > shown && !(failed && !list) && books.length > 0 && (
        <button type="button" disabled={waiting} onClick={() => go(filters, shown + PAGE)} className="mt-14 rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep disabled:opacity-60">
          {waiting ? "Loading …" : "Show more"}
        </button>
      )}
    </section>
  );
}
