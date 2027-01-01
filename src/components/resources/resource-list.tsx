"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Choice } from "@/components/ui/choice";
import { searchForm } from "@/content/blog";
import { contentLanguages } from "@/content/publications";
import { purposeKeys, purposeOf, RESOURCE_PAGE as PAGE, RESOURCE_PURPOSE as IN_PURPOSE, resourceSubjects, resourceTypes, slugInFragment, studyPurposes, type ResourceSection, type ResourceSubject, type ResourceType, type StudyPurpose } from "@/content/resources";
import type { SiteResource } from "@/lib/cms/queries";
import { rememberSearch } from "@/lib/last-search";
import { knownResources, loadResources } from "@/lib/resource-list";
import { useAddressSearch } from "@/lib/use-address-search";
import { entryId } from "./parts";
import { BibliographyRow, CATALOGUE, CatalogueRow, DeskRow } from "./rows";

/** With fewer entries than this, everything is in view and there is nothing to search. */
const ENOUGH_TO_SEARCH = 8;
const NAMES = ["q", "for", "type", "subject", "language", "year"] as const;
type Filters = Record<(typeof NAMES)[number], string | null>;
const NONE = Object.fromEntries(NAMES.map((name) => [name, null])) as Filters;

/** What occurs in the whole section, so that nothing is offered without a choice. */
export type Occurring = { languages: string[]; purposes: Partial<Record<StudyPurpose, number>>; subjects: string[]; types: string[]; years: number[] };

const looks = {
  study: { path: "/resources", name: "Study Resources", title: "All resources", noun: ["resource", "resources"], Row: DeskRow },
  research: { path: "/research", name: "Research", title: "More research", noun: ["item", "items"], Row: BibliographyRow },
  library: { path: "/digital-library", name: "Digital Library", title: "The catalogue", noun: ["document", "documents"], Row: CatalogueRow },
} as const;

/** All words of the search, in any order, in what the list says about an entry. */
function matches(r: SiteResource, filters: Filters, words: string[]) {
  if (filters.for && purposeOf(r.type) !== filters.for) return false;
  if ((filters.type && r.type !== filters.type) || (filters.language && r.language !== filters.language) || (filters.year && String(r.year) !== filters.year)) return false;
  if (filters.subject && !r.subjects.includes(filters.subject as ResourceSubject)) return false;
  if (!words.length) return true;
  const text = searchForm(
    [r.title, r.summary, r.institution, r.publishedIn, r.date, r.type && resourceTypes[r.type], r.link?.host, ...r.subjects.map((key) => resourceSubjects[key]), ...r.authors.flatMap(({ affiliation, name }) => [name, affiliation])].filter(Boolean).join(" "),
  );
  return words.every((word) => text.includes(word));
}

/** The entries under their headings: by purpose for Study Resources, else by year. */
function groupsOf(section: ResourceSection, list: SiteResource[]) {
  if (section === "study") return purposeKeys.map((key) => ({ key, title: studyPurposes[key].label as string, rows: list.filter(({ type }) => purposeOf(type) === key) })).filter(({ rows }) => rows.length);
  const years = new Map<string, SiteResource[]>();
  for (const r of list) {
    const name = r.year ? String(r.year) : "";
    years.set(name, [...(years.get(name) ?? []), r]);
  }
  return [...years].map(([year, rows]) => ({ key: year || "undated", title: year || "Year not known", rows }));
}

const quiet = "text-sm font-medium text-forest underline underline-offset-4";
const pill = "rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep disabled:opacity-60";

/**
 * The list of one section, with its search and filters. Those are kept in the
 * page's address. Also finds the entry that "#item-…" names: in a part of the
 * list that is not shown yet, or on another page if it has moved.
 */
export function ResourceList({
  displayed,
  first,
  occurring,
  section,
  total,
}: {
  /** Entries that stand above the list already. Only a search shows them here again. */
  displayed: string[];
  /** Everything, or the entries that are shown at first. */
  first: SiteResource[];
  occurring: Occurring;
  section: ResourceSection;
  total: number;
}) {
  const { name, noun, path, Row, title } = looks[section];
  const router = useRouter();
  // What is being typed. It goes into the address after a short pause.
  const [typed, setTyped] = useState<string | null>(null);
  const [address, replace] = useAddressSearch(() => setTyped(null));
  const [loaded, setLoaded] = useState(() => knownResources(section));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [marked, setMarked] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  // Only what can really be chosen counts. Anything else in the address is ignored.
  const searchable = total >= ENOUGH_TO_SEARCH;
  const one = (list: readonly string[], key: (typeof NAMES)[number]) => {
    const value = address.get(key);
    return searchable && list.length > 1 && value && list.includes(value) ? value : null;
  };
  const filters: Filters = {
    q: (searchable && (address.get("q") ?? "").slice(0, 100)) || null,
    // Also in a short list, because the button under a group leads there.
    for: purposeKeys.find((key) => key === address.get("for") && section === "study" && occurring.purposes[key]) ?? null,
    type: one(occurring.types, "type"),
    subject: one(occurring.subjects, "subject"),
    language: one(occurring.languages, "language"),
    year: one(occurring.years.map(String), "year"),
  };
  const shown = Math.max(PAGE, Number(address.get("show")) || 0);
  const words = searchForm(filters.q ?? "").split(" ").filter(Boolean);
  const filtered = NAMES.some((key) => (key === "q" ? words.length : filters[key]));

  const whole = first.length === total;
  const list = whole ? first : loaded;
  const wanted = !whole && (filtered || shown > PAGE);
  useEffect(() => {
    if (!wanted) return;
    let open = true;
    loadResources(section).then(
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
  }, [attempt, section, wanted]);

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

  // "#item-…": marks the entry, brings it into the list, or finds out where it is now.
  useEffect(() => {
    let open = true;
    const find = async () => {
      const slug = slugInFragment(window.location.hash);
      setMissing(false);
      setMarked(slug ?? null);
      if (!slug || document.getElementById(entryId(slug))) return;
      const all = whole ? first : await loadResources(section).catch(() => []);
      if (!open) return;
      const entry = all.find((r) => r.slug === slug);
      if (entry && section !== "research") {
        setLoaded(all);
        const group = section === "study" ? { ...NONE, for: purposeOf(entry.type) } : NONE;
        const among = all.filter((r) => (group.for ? purposeOf(r.type) === group.for : !displayed.includes(r.slug)));
        const hash = window.location.hash;
        setTyped(null);
        go(group, Math.ceil((among.indexOf(entry) + 1) / PAGE) * PAGE);
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
        // Two frames: one to put the rows into the page, one to lay them out.
        requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(entryId(slug))?.scrollIntoView()));
        return;
      }
      const answer = await fetch(`/resources/where/${slug}`)
        .then((response) => (response.ok ? (response.json() as Promise<{ href: string | null }>) : null))
        .catch(() => null);
      if (!open || !answer) return;
      if (answer.href && !answer.href.startsWith(`${path}#`)) router.replace(answer.href);
      else setMissing(true);
    };
    void find();
    // A link inside the page changes the address without telling anybody.
    const pressed = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="#item-"]');
      if (link) setMarked(slugInFragment(link.getAttribute("href")!) ?? null);
    };
    window.addEventListener("hashchange", find);
    window.addEventListener("click", pressed, true);
    return () => {
      open = false;
      window.removeEventListener("hashchange", find);
      window.removeEventListener("click", pressed, true);
    };
    // Only another list, never a search in it, looks for the entry again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first, section]);

  const matching = filtered ? list?.filter((r) => matches(r, filters, words)) : (list ?? first).filter(({ slug }) => !displayed.includes(slug));
  const count = filtered ? (matching?.length ?? 0) : total - displayed.length;
  // Study Resources show the beginning of each group. Its button then shows that group alone.
  const cut = section === "study" && !filtered;
  const rows = (cut ? matching : matching?.slice(0, shown)) ?? [];
  const waiting = wanted && !list && !failed;
  const groups = filtered && section === "study" ? [{ key: "results", title: "", rows }] : groupsOf(section, rows);
  const row = (resource: SiteResource) => <Row key={resource.slug} resource={resource} marked={marked === resource.slug} addressed={section !== "research" && !displayed.includes(resource.slug)} />;
  const options = (labels: Record<string, string>, keys: readonly string[]) => Object.keys(labels).filter((key) => keys.includes(key)).map((value) => ({ value, label: labels[value] }));

  return (
    <section aria-labelledby="list-title" aria-busy={waiting || undefined} className={filtered || count > 0 || missing ? "" : "hidden"}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="list-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
          {filtered ? (filters.for ? studyPurposes[filters.for as StudyPurpose].label : "Results") : displayed.length || section !== "study" ? title : "On the desk"}
        </h2>
        <p role="status" className="text-sm text-charcoal/70">
          {waiting ? "Searching …" : filtered && list ? `${count} ${noun[count === 1 ? 0 : 1]}` : ""}
        </p>
      </div>
      {missing && (
        <p role="alert" className="mt-8 max-w-xl border-l-2 border-crimson pl-5 leading-relaxed">
          The entry that this link leads to is no longer on the website.
        </p>
      )}

      {searchable && (
        <Reveal y={16}>
          <form
            role="search"
            aria-label={name}
            onSubmit={(event) => {
              event.preventDefault();
              if (typed !== null) search(typed);
            }}
            onFocus={() => {
              if (!whole) loadResources(section).then(setLoaded, () => {});
            }}
            className="mt-10 flex flex-wrap items-center gap-3"
          >
            <label className="relative w-full lg:mr-3 lg:w-96">
              <span className="sr-only">Search by title, name or subject</span>
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1 size-5 -translate-y-1/2 text-forest" />
              <input
                type="search"
                value={typed ?? filters.q ?? ""}
                maxLength={100}
                onChange={(event) => setTyped(event.target.value)}
                onBlur={() => typed !== null && search(typed)}
                placeholder="Title, name or subject"
                className="w-full appearance-none rounded-none border-b border-charcoal/45 bg-transparent py-3 pr-2 pl-10 text-lg transition-colors duration-300 placeholder:text-charcoal/70 focus:border-forest focus-visible:shadow-[0_1px_0_0_var(--color-forest)] focus-visible:outline-none"
              />
            </label>
            {section !== "study" && occurring.years.length > 1 && (
              <Choice label="Year" all="All years" value={filters.year} options={occurring.years.map((year) => ({ value: String(year), label: String(year) }))} onChange={(year) => choose({ year })} />
            )}
            {occurring.types.length > 1 && <Choice label="Type" all="All types" value={filters.type} options={options(resourceTypes satisfies Record<ResourceType, string>, occurring.types)} onChange={(type) => choose({ type })} />}
            {occurring.subjects.length > 1 && <Choice label="Subject" all="All subjects" value={filters.subject} options={options(resourceSubjects, occurring.subjects)} onChange={(subject) => choose({ subject })} />}
            {occurring.languages.length > 1 && <Choice label="Language" all="All languages" value={filters.language} options={options(contentLanguages, occurring.languages)} onChange={(language) => choose({ language })} />}
            {filtered && (
              <button type="button" onClick={clear} className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-medium text-charcoal underline decoration-charcoal/30 underline-offset-4 hover:text-forest">
                <X aria-hidden="true" className="size-4" />
                Clear
              </button>
            )}
          </form>
        </Reveal>
      )}

      {failed && !list && (
        <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
          <p>The list could not be loaded. Check your connection.</p>
          <button type="button" onClick={() => setAttempt(attempt + 1)} className={`mt-3 ${quiet}`}>
            Try again
          </button>
        </div>
      )}
      {filtered && list && !count && (
        <div className="mt-10 max-w-xl border-l-2 border-crimson pl-5">
          <p className="font-medium">Nothing matches this.</p>
          <p className="mt-1 leading-relaxed text-charcoal/75">Try fewer words or another spelling. The search looks at titles, descriptions, names and subjects, not inside the documents.</p>
          <button type="button" onClick={clear} className={`mt-3 ${quiet}`}>
            Show everything
          </button>
        </div>
      )}

      {section === "library" && rows.length > 0 && (
        <div aria-hidden="true" className={`mt-12 hidden gap-x-6 text-sm text-charcoal/65 lg:grid ${CATALOGUE}`}>
          <span>Title</span>
          <span>Type</span>
          <span>Language</span>
          <span>File or source</span>
        </div>
      )}
      {groups.map(({ key, rows: all, title: heading }) => {
        const some = cut ? all.slice(0, IN_PURPOSE) : all;
        const every = cut ? (occurring.purposes[key as StudyPurpose] ?? 0) : 0;
        const list = <ul className="border-b border-charcoal/15">{some.map(row)}</ul>;
        if (!heading) return <div key={key} className="mt-10">{list}</div>;
        if (section === "study") {
          return (
            <div key={key} className="mt-14">
              <h3 id={`for-${key}`} className="mb-4 flex items-center gap-4 font-serif text-2xl tracking-tight text-forest sm:text-3xl">
                <span aria-hidden="true" className="h-0.5 w-8 bg-crimson" />
                {heading}
              </h3>
              {list}
              {every > IN_PURPOSE && (
                <button
                  type="button"
                  onClick={() => {
                    go({ ...NONE, for: key });
                    document.getElementById("list-title")?.scrollIntoView();
                  }}
                  className={`mt-5 ${quiet}`}
                >
                  Show all {every}
                  <span className="sr-only"> under {heading}</span>
                </button>
              )}
            </div>
          );
        }
        return (
          <div key={key} className={section === "library" ? "mt-10" : "mt-10 grid grid-cols-1 gap-x-8 lg:grid-cols-[9rem_minmax(0,1fr)]"}>
            {section === "library" ? (
              <h3 className="mb-0 inline-block rounded-t-md border border-b-0 border-charcoal/15 bg-sage px-5 py-2 font-serif text-xl text-forest tabular-nums">{heading}</h3>
            ) : (
              <h3 className="mb-4 font-serif text-3xl text-forest tabular-nums lg:mb-0 lg:border-t lg:border-charcoal/15 lg:pt-7 lg:text-4xl">{heading}</h3>
            )}
            {list}
          </div>
        );
      })}

      {!cut && count > shown && !(failed && !list) && rows.length > 0 && (
        <button type="button" disabled={waiting} onClick={() => go(filters, shown + PAGE)} className={`mt-10 ${pill}`}>
          {waiting ? "Loading …" : "Show more"}
        </button>
      )}
    </section>
  );
}
