"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import { textLanguage } from "@/components/about/prose";
import { Titled } from "@/components/blog/meta";
import { Reveal } from "@/components/motion/reveal";
import { Choice } from "@/components/ui/choice";
import { DIGEST_PAGE as PAGE, digestEditions, editionKeys, type EditionKey } from "@/content/digest";
import { contentLanguages, months as monthNames } from "@/content/publications";
import type { EditionSummary } from "@/lib/cms/queries";
import { rememberSearch } from "@/lib/last-search";
import { useAddressSearch } from "@/lib/use-address-search";
import { Contents, DraftMark, nameWithinMonth } from "./meta";

const HOME = "/monthly-digest";
/** With fewer editions than this, all of them are in view and there is nothing to choose. */
const ENOUGH_TO_FILTER = 4;

type Filters = { year: number | null; month: number | null; edition: EditionKey | null; language: EditionSummary["language"] | null };
const NONE: Filters = { year: null, month: null, edition: null, language: null };

const matches = (e: EditionSummary, { edition, language, month, year }: Filters) =>
  (!year || e.year === year) && (!month || e.month === month) && (!edition || e.edition === edition) && (!language || e.language === language);

/** The values that really occur, so that nothing is offered without a choice. */
const valuesOf = <K extends keyof Filters>(list: EditionSummary[], name: K) => [...new Set(list.map((e) => e[name]))];

const titleLink = "transition-colors duration-300 after:absolute after:inset-0 hover:text-forest";

/** One month with its editions. Most have one, and then the month itself is the link. */
function Month({ editions }: { editions: EditionSummary[] }) {
  const [first] = editions;
  const name = monthNames[first.month - 1];
  const single = editions.length === 1 && !first.named && first.edition === "general";
  return (
    <li className="border-t border-charcoal/15 py-6">
      <div className={single ? "group relative" : undefined}>
        <h4 className="font-serif text-2xl tracking-tight sm:text-[1.75rem]">
          {single ? (
            // Not fetched in advance: a long archive would otherwise load every edition it shows.
            <Link href={`${HOME}/${first.slug}`} prefetch={false} className={titleLink}>
              {name}
              <span className="sr-only"> {first.year}</span>
            </Link>
          ) : (
            <>
              {name}
              <span className="sr-only"> {first.year}</span>
            </>
          )}
        </h4>
        {single && <About edition={first} />}
      </div>
      {!single && (
        <ul className="mt-3 space-y-5">
          {editions.map((e) => {
            const title = nameWithinMonth(e);
            return (
              <li key={e.slug} className="group relative">
                <Link href={`${HOME}/${e.slug}`} prefetch={false} lang={textLanguage(title)} className={`font-serif text-xl leading-snug break-words ${titleLink}`}>
                  <Titled text={title} />
                </Link>
                {e.named && e.edition !== "general" && <p className="mt-1 text-sm font-medium text-forest">{digestEditions[e.edition].label} edition</p>}
                <About edition={e} />
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function About({ edition: e }: { edition: EditionSummary }) {
  return (
    <>
      {e.summary && (
        <p lang={textLanguage(e.summary)} className="mt-2 line-clamp-2 leading-relaxed break-words text-charcoal/70">
          {e.summary}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {e.draft && <DraftMark />}
        <Contents edition={e} />
      </div>
    </>
  );
}

/** Whole years, the latest first, until there are at least `wanted` editions. */
function yearsUntil(list: EditionSummary[], wanted: number) {
  const years = new Map<number, Map<number, EditionSummary[]>>();
  let count = 0;
  for (const e of list) {
    if (!years.has(e.year)) {
      if (count >= wanted) break;
      years.set(e.year, new Map());
    }
    const year = years.get(e.year)!;
    year.set(e.month, [...(year.get(e.month) ?? []), e]);
    count++;
  }
  return { count, years };
}

const quiet = "inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-medium text-charcoal underline decoration-charcoal/30 underline-offset-4 hover:text-forest";

/** All editions by year and month. The page holds the whole index: it is small, because the texts stay with the editions. */
export function DigestArchive({ children, editions, latest }: { /** The latest edition, shown while nothing is chosen. */ children: React.ReactNode; editions: EditionSummary[]; latest: string }) {
  const [address, replace] = useAddressSearch();
  useEffect(() => rememberSearch(HOME), []);

  // Only what can really be chosen counts. Anything else in the address is ignored.
  const filterable = editions.length >= ENOUGH_TO_FILTER;
  const one = <T,>(list: T[], value: unknown) => (filterable && list.length > 1 ? (list.find((item) => String(item) === value) ?? null) : null);
  const years = valuesOf(editions, "year") as number[];
  const year = one(years, address.get("year"));
  const months = (valuesOf(year ? editions.filter((e) => e.year === year) : editions, "month") as number[]).sort((a, b) => a - b);
  const types = editionKeys.filter((key) => editions.some(({ edition }) => edition === key));
  const languages = (["en", "bn", "mixed"] as const).filter((key) => editions.some(({ language }) => language === key));
  const filters: Filters = {
    year,
    month: one(months, address.get("month")),
    edition: one(types, address.get("edition")),
    language: one([...languages], address.get("language")),
  };
  const filtered = Object.values(filters).some(Boolean);
  const wanted = Math.max(PAGE, Number(address.get("show")) || 0);

  const go = (next: Filters, show = PAGE) => {
    const search = new URLSearchParams(Object.entries(next).flatMap(([name, value]) => (value ? [[name, String(value)]] : [])));
    if (show > PAGE) search.set("show", String(show));
    replace(search);
    rememberSearch(HOME);
  };

  const list = filtered ? editions.filter((e) => matches(e, filters)) : editions.filter(({ slug }) => slug !== latest);
  const shown = yearsUntil(list, wanted);

  return (
    <div className="mt-14 mb-16">
      {!filtered && children}

      {(filtered || list.length > 0) && (
        <section aria-labelledby="archive-title" className={filtered ? "" : "mt-20 sm:mt-24"}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h2 id="archive-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
              Archive
            </h2>
            <p role="status" className="text-sm text-charcoal/65">
              {filtered && (list.length === 1 ? "1 edition" : `${list.length || "No"} editions`)}
            </p>
          </div>

          {filterable && (years.length > 1 || months.length > 1 || types.length > 1 || languages.length > 1) && (
            <div role="group" aria-label="Choose editions" className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-4">
              {years.length > 1 && (
                <ul aria-label="Year" className="mr-4 flex flex-wrap gap-x-5 gap-y-1">
                  {[null, ...years].map((value) => (
                    <li key={value}>
                      <button
                        type="button"
                        aria-pressed={filters.year === value}
                        onClick={() => go({ ...filters, month: null, year: value })}
                        className="border-b-2 border-transparent py-2 font-serif text-xl text-charcoal/75 tabular-nums transition-colors duration-300 hover:text-forest aria-pressed:border-crimson aria-pressed:text-forest"
                      >
                        {value ?? "All years"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {months.length > 1 && (
                <Choice
                  label="Month"
                  all="All months"
                  value={filters.month ? String(filters.month) : null}
                  options={months.map((month) => ({ value: String(month), label: monthNames[month - 1] }))}
                  onChange={(value) => go({ ...filters, month: Number(value) || null })}
                />
              )}
              {types.length > 1 && (
                <Choice
                  label="Edition"
                  all="All editions"
                  value={filters.edition}
                  options={types.map((key) => ({ value: key, label: digestEditions[key].label }))}
                  onChange={(value) => go({ ...filters, edition: value as EditionKey | null })}
                />
              )}
              {languages.length > 1 && (
                <Choice
                  label="Language"
                  all="All languages"
                  value={filters.language}
                  options={languages.map((key) => ({ value: key, label: contentLanguages[key] }))}
                  onChange={(value) => go({ ...filters, language: value as Filters["language"] })}
                />
              )}
              {filtered && (
                <button type="button" onClick={() => go(NONE)} className={quiet}>
                  <X aria-hidden="true" className="size-4" />
                  Clear
                </button>
              )}
            </div>
          )}

          {filtered && !list.length && (
            <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
              <p className="font-medium">There is no such edition.</p>
              <p className="mt-1 leading-relaxed text-charcoal/70">Not every month had a digest, or one of each type. Try another month or all years.</p>
              <button type="button" onClick={() => go(NONE)} className="mt-3 text-sm font-medium text-forest underline underline-offset-4">
                Show all editions
              </button>
            </div>
          )}

          {[...shown.years].map(([year, byMonth]) => (
            <Reveal key={year} y={16} className="mt-12">
              <h3 className="font-serif text-5xl leading-none font-light text-forest tabular-nums sm:text-6xl">{year}</h3>
              <ul className="mt-6 grid gap-x-14 lg:grid-cols-2">
                {[...byMonth].map(([month, editions]) => (
                  <Month key={month} editions={editions} />
                ))}
              </ul>
            </Reveal>
          ))}

          {shown.count < list.length && (
            <button
              type="button"
              onClick={() => go(filters, shown.count + PAGE)}
              className="mt-10 rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep"
            >
              Show earlier years
            </button>
          )}
        </section>
      )}
    </div>
  );
}
