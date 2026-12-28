"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { textLanguage } from "@/components/about/prose";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { BLOG_PAGE as PAGE, blogTopics, searchForm, type BlogTopic } from "@/content/blog";
import { months as monthNames } from "@/content/publications";
import { knownArticles, loadArticles, rememberSearch } from "@/lib/blog-index";
import type { ArticleSummary } from "@/lib/cms/queries";
import { ArticleMeta, Byline, Titled } from "./meta";

/** With fewer articles than this, everything is in view and there is nothing to search. */
const ENOUGH_TO_SEARCH = 4;

type Choices = { years: { year: number; months: [month: number, count: number][] }[]; topics: BlogTopic[]; languages: ("bn" | "en")[] };
type Filters = { q: string; year: number | null; month: number | null; language: string | null; topic: string | null };

/**
 * The search, the filters and the length of the list, kept in the page's
 * address as in the event list: Back returns to the same view, and the address
 * can be shared. The page itself stays static.
 */
function useListAddress(onReturn: () => void) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const search = useSyncExternalStore(
    (notify) => {
      const returned = () => {
        onReturn();
        notify();
      };
      window.addEventListener("popstate", returned);
      return () => window.removeEventListener("popstate", returned);
    },
    () => window.location.search,
    () => "",
  );
  return {
    address: new URLSearchParams(search),
    go(filters: Partial<Filters>, shown = PAGE) {
      const next = new URLSearchParams();
      for (const name of ["q", "year", "month", "language", "topic"] as const) if (filters[name]) next.set(name, String(filters[name]));
      if (shown > PAGE) next.set("show", String(shown));
      window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
      rememberSearch(window.location.search);
      refresh();
    },
  };
}

/** All words of the search, in any order, in the title, the summary or the names of the authors. */
function matches(article: ArticleSummary, { language, month, topic, year }: Filters, words: string[]) {
  const [y, m] = article.date.split("-").map(Number);
  if ((year && y !== year) || (month && m !== month) || (language && article.language !== language) || (topic && article.topic !== topic)) return false;
  if (!words.length) return true;
  const text = searchForm([article.title, article.summary, ...article.authors].join(" "));
  return words.every((word) => text.includes(word));
}

const titleLink = "transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest";

/** The article at the top. Without a photograph, its title takes the whole width. */
function LeadArticle({ article: a, label }: { article: ArticleSummary; label: string }) {
  const { image } = a;
  return (
    <article className={`group relative border-t-2 border-forest pt-8 ${image ? "grid items-center gap-8 lg:grid-cols-12 lg:gap-14 lg:pt-10" : "lg:pt-10"}`}>
      {image && (
        <div className="relative aspect-[3/2] overflow-hidden rounded-[1.25rem] bg-sage lg:col-span-7">
          <ImageReveal className="absolute inset-0 overflow-hidden">
            <Image
              src={image.src}
              alt={image.alt}
              fill
              preload
              sizes="(min-width: 1440px) 49rem, (min-width: 1024px) 56vw, 94vw"
              unoptimized={image.unoptimized}
              className="object-cover transition-transform duration-[1.2s] ease-editorial group-hover:scale-[1.03]"
            />
          </ImageReveal>
        </div>
      )}
      <Reveal className={image ? "min-w-0 lg:col-span-5" : "min-w-0"}>
        <p className="text-sm font-medium text-charcoal/75">{label}</p>
        <h2
          lang={textLanguage(a.title)}
          className={`mt-4 font-serif leading-[1.12] tracking-tight text-balance break-words ${image ? "text-3xl sm:text-4xl xl:text-5xl" : "max-w-5xl text-4xl font-light sm:text-5xl lg:text-6xl"}`}
        >
          <Link href={`/blog/${a.slug}`} className={titleLink}>
            <Titled text={a.title} />
          </Link>
        </h2>
        {a.summary && (
          <p lang={textLanguage(a.summary)} className={`mt-5 leading-relaxed break-words text-charcoal/75 ${image ? "" : "max-w-3xl text-lg"}`}>
            {a.summary}
          </p>
        )}
        {a.authors.length > 0 && (
          <p className="mt-6 font-medium break-words">
            <Byline names={a.authors} />
          </p>
        )}
        <div className="mt-2">
          <ArticleMeta article={a} />
        </div>
      </Reveal>
    </article>
  );
}

function ArticleRow({ article: a }: { article: ArticleSummary }) {
  return (
    <li className="group relative flex items-start justify-between gap-5 border-t border-charcoal/15 py-8 sm:gap-10">
      <div className="min-w-0">
        <h4 lang={textLanguage(a.title)} className="max-w-3xl font-serif text-2xl leading-snug tracking-tight break-words sm:text-[1.75rem]">
          <Link href={`/blog/${a.slug}`} className={titleLink}>
            <Titled text={a.title} />
          </Link>
        </h4>
        {a.summary && (
          <p lang={textLanguage(a.summary)} className="mt-3 line-clamp-3 max-w-2xl leading-relaxed break-words text-charcoal/70">
            {a.summary}
          </p>
        )}
        {a.authors.length > 0 && (
          <p className="mt-4 text-sm font-medium break-words">
            <Byline names={a.authors} />
          </p>
        )}
        <div className="mt-1.5">
          <ArticleMeta article={a} />
        </div>
      </div>
      {a.image && (
        <div className="relative mt-1 aspect-square w-24 shrink-0 overflow-hidden rounded-xl bg-sage sm:aspect-[4/3] sm:w-52">
          <Image
            src={a.image.src}
            alt={a.image.alt}
            fill
            sizes="(min-width: 640px) 13rem, 6rem"
            unoptimized={a.image.unoptimized}
            className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
          />
        </div>
      )}
    </li>
  );
}

/** A native list of choices, so that it works with every keyboard, screen reader and phone. */
function Choice({ all, label, onChange, options, value }: { all: string; label: string; onChange: (value: string | null) => void; options: { label: string; value: string }[]; value: string | null }) {
  return (
    <label className="relative inline-flex max-w-full">
      <span className="sr-only">{label}</span>
      <select
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        className={`max-w-full cursor-pointer appearance-none truncate rounded-full border py-2.5 pr-10 pl-5 text-sm transition-colors duration-300 hover:border-forest ${value ? "border-forest bg-forest text-ivory" : "border-charcoal/45 bg-ivory text-charcoal"}`}
      >
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className={`pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 ${value ? "text-ivory" : "text-charcoal/60"}`} />
    </label>
  );
}

const countArticles = (count: number) => (count === 1 ? "1 article" : `${count} articles`);
const button = "rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep disabled:opacity-60";

export function ArticleList({
  choices,
  first,
  lead,
  total,
}: {
  choices: Choices;
  /** The lead article, and then as many of the others as the page carries. */
  first: ArticleSummary[];
  lead: { slug: string; chosen: boolean };
  total: number;
}) {
  // What is being typed. It goes into the address after a short pause.
  const [typed, setTyped] = useState<string | null>(null);
  const { address, go } = useListAddress(() => setTyped(null));
  const [loaded, setLoaded] = useState(knownArticles);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Only what can really be chosen counts. Anything else in the address is ignored.
  const searchable = total >= ENOUGH_TO_SEARCH;
  const one = <T,>(list: T[], value: T | null) => (searchable && list.length > 1 && value !== null && list.includes(value) ? value : null);
  const year = one(choices.years.map((entry) => entry.year), Number(address.get("year")));
  const months = choices.years.find((entry) => entry.year === year)?.months ?? [];
  const filters: Filters = {
    q: searchable ? (address.get("q") ?? "").slice(0, 100) : "",
    year,
    month: one(months.map(([month]) => month), Number(address.get("month"))),
    language: one<string>(choices.languages, address.get("language")),
    topic: one<string>(choices.topics, address.get("topic")),
  };
  const shown = Math.max(PAGE, Number(address.get("show")) || 0);
  const words = searchForm(filters.q).split(" ").filter(Boolean);
  const filtered = Boolean(words.length || filters.year || filters.language || filters.topic);

  const whole = first.length === total;
  const articles = whole ? first : loaded;
  const wanted = !whole && (filtered || shown > PAGE);
  useEffect(() => {
    if (!wanted) return;
    let open = true;
    loadArticles().then(
      (list) => {
        if (!open) return;
        setLoaded(list);
        setFailed(false);
      },
      () => open && setFailed(true),
    );
    return () => {
      open = false;
    };
  }, [attempt, wanted]);

  useEffect(() => rememberSearch(window.location.search), []);

  const search = (text: string) => {
    if (text.trim() !== filters.q) go({ ...filters, q: text.trim() });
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
    go({});
  };
  const prepare = () => {
    if (!whole) loadArticles().then(setLoaded, () => {});
  };

  const leading = filtered ? undefined : (articles ?? first).find(({ slug }) => slug === lead.slug);
  const matching = filtered ? articles?.filter((article) => matches(article, filters, words)) : (articles ?? first).filter(({ slug }) => slug !== lead.slug);
  const count = filtered ? (matching?.length ?? 0) : total - 1;
  const list = matching?.slice(0, shown) ?? [];
  const waiting = wanted && !articles && !failed;
  const byYear = new Map<string, ArticleSummary[]>();
  for (const article of list) {
    const name = article.date.slice(0, 4);
    byYear.set(name, [...(byYear.get(name) ?? []), article]);
  }

  return (
    <div className="mt-14 mb-16">
      {searchable && (
        <Reveal delay={0.2}>
          <form
            role="search"
            aria-label="ESC Blog"
            onSubmit={(event) => {
              event.preventDefault();
              if (typed !== null) search(typed);
            }}
            onFocus={prepare}
            className="mb-14 flex flex-wrap items-center gap-3"
          >
            <label className="relative w-full lg:mr-3 lg:w-96">
              <span className="sr-only">Search by title, author or summary</span>
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1 size-5 -translate-y-1/2 text-forest" />
              <input
                type="search"
                value={typed ?? filters.q}
                maxLength={100}
                onChange={(event) => setTyped(event.target.value)}
                onBlur={() => typed !== null && search(typed)}
                placeholder="Title, author or summary"
                className="w-full appearance-none rounded-none border-b border-charcoal/45 bg-transparent py-3 pr-2 pl-10 text-lg transition-colors duration-300 placeholder:text-charcoal/70 focus:border-forest focus-visible:outline-none focus-visible:shadow-[0_1px_0_0_var(--color-forest)]"
              />
            </label>
            {choices.years.length > 1 && (
              <Choice
                label="Year"
                all="All years"
                value={filters.year ? String(filters.year) : null}
                options={choices.years.map(({ months, year }) => ({ value: String(year), label: `${year} (${months.reduce((sum, [, n]) => sum + n, 0)})` }))}
                onChange={(value) => choose({ year: Number(value) || null, month: null })}
              />
            )}
            {months.length > 1 && (
              <Choice
                label="Month"
                all="All months"
                value={filters.month ? String(filters.month) : null}
                options={months.map(([month, n]) => ({ value: String(month), label: `${monthNames[month - 1]} (${n})` }))}
                onChange={(value) => choose({ month: Number(value) || null })}
              />
            )}
            {choices.languages.length > 1 && (
              <Choice
                label="Language"
                all="Both languages"
                value={filters.language}
                options={[
                  { value: "en", label: "English" },
                  { value: "bn", label: "Bangla" },
                ]}
                onChange={(language) => choose({ language })}
              />
            )}
            {choices.topics.length > 1 && (
              <Choice
                label="Topic"
                all="All topics"
                value={filters.topic}
                options={(Object.keys(blogTopics) as BlogTopic[]).filter((topic) => choices.topics.includes(topic)).map((topic) => ({ value: topic, label: blogTopics[topic] }))}
                onChange={(topic) => choose({ topic })}
              />
            )}
            {filtered && (
              <button type="button" onClick={clear} className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-medium text-charcoal underline decoration-charcoal/30 underline-offset-4 hover:text-forest">
                <X aria-hidden="true" className="size-4" />
                Clear
              </button>
            )}
          </form>
        </Reveal>
      )}

      {leading && <LeadArticle article={leading} label={lead.chosen ? "Featured" : "Latest"} />}

      {(filtered || count > 0) && (
        <section aria-labelledby="articles-title" aria-busy={waiting || undefined} className={leading ? "mt-20 sm:mt-24" : ""}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h2 id="articles-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
              {filtered ? "Results" : lead.chosen ? "Latest articles" : "Earlier articles"}
            </h2>
            <p role="status" className="text-sm text-charcoal/65">
              {waiting ? "Searching …" : filtered && articles ? countArticles(count) : ""}
            </p>
          </div>

          {failed && !articles && (
            <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
              <p>The list of articles could not be loaded. Check your connection.</p>
              <button type="button" onClick={() => setAttempt(attempt + 1)} className="mt-3 text-sm font-medium text-forest underline underline-offset-4">
                Try again
              </button>
            </div>
          )}

          {filtered && articles && !count && (
            <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
              <p className="font-medium">No article matches this.</p>
              <p className="mt-1 leading-relaxed text-charcoal/70">
                Try fewer words or another spelling. The search looks at titles, summaries and authors, not at the full text.
              </p>
              <button type="button" onClick={clear} className="mt-3 text-sm font-medium text-forest underline underline-offset-4">
                Show all articles
              </button>
            </div>
          )}

          {[...byYear].map(([name, rows]) => (
            <div key={name} className="mt-10 grid gap-x-8 lg:grid-cols-[9rem_minmax(0,1fr)]">
              <h3 className="mb-4 font-serif text-3xl text-forest tabular-nums lg:mb-0 lg:border-t lg:border-charcoal/15 lg:pt-7 lg:text-4xl">{name}</h3>
              <ul>
                {rows.map((article) => (
                  <ArticleRow key={article.slug} article={article} />
                ))}
              </ul>
            </div>
          ))}

          {count > shown && !(failed && !articles) && list.length > 0 && (
            <button type="button" disabled={waiting} onClick={() => go(filters, shown + PAGE)} className={`mt-10 ${button}`}>
              {waiting ? "Loading …" : "Show more articles"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
