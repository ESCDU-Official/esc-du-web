import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { textLanguage } from "@/components/about/prose";
import type { SiteResource } from "@/lib/cms/queries";
import { detailsOf, DraftMark, entryId, EntryFiles, EntryLink, hasMakers, Makers, Permalink, ResourceCover, Text, typeOf } from "./parts";

export type RowProps = {
  resource: SiteResource;
  /** The page's address names this entry. */
  marked: boolean;
  /** False where the entry stands elsewhere on the page already, and has its address there. */
  addressed: boolean;
};

const stretched = "transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest";
const place = ({ addressed, marked, resource }: RowProps) => ({
  id: addressed ? entryId(resource.slug) : undefined,
  className: `group relative border-t border-charcoal/15 transition-[background-color,box-shadow] duration-700 focus:outline-none ${marked ? "bg-mint/30 shadow-[-0.75rem_0_0_rgb(169_219_187/0.3),0.75rem_0_0_rgb(169_219_187/0.3),inset_3px_0_0_-1px_var(--color-crimson)]" : ""}`,
});
const Heading = ({ children, className, resource: { title } }: { children: React.ReactNode; className: string; resource: SiteResource }) => (
  <h4 lang={textLanguage(title)} className={`font-serif tracking-tight break-words ${className}`}>
    {children}
  </h4>
);

/** Study Resources: compact, one idea for each column. */
export function DeskRow(props: RowProps) {
  const { resource: r } = props;
  const { className, id } = place(props);
  return (
    <li id={id} className={`${className} grid gap-x-8 gap-y-2 py-5 sm:grid-cols-[minmax(0,1fr)_2rem] lg:grid-cols-[8rem_minmax(0,1fr)_minmax(0,15rem)_2rem]`}>
      <p className="flex items-start gap-3 text-sm font-medium text-forest lg:pt-1">
        {typeOf(r)}
        {r.draft && <DraftMark />}
      </p>
      <div className="min-w-0 sm:col-start-1 lg:col-start-2">
        <Heading resource={r} className="text-xl leading-snug sm:text-[1.375rem]">
          <EntryLink resource={r} className={stretched}>
            <Text serif>{r.title}</Text>
          </EntryLink>
        </Heading>
        {r.summary && (
          <p className="mt-1.5 max-w-2xl leading-relaxed break-words text-charcoal/75">
            <Text>{r.summary}</Text>
          </p>
        )}
        {hasMakers(r) && (
          <p className="mt-2 text-sm break-words text-charcoal/75">
            <Makers resource={r} />
            {r.date && `, ${r.date}`}
          </p>
        )}
        {(detailsOf(r) || (!hasMakers(r) && r.date)) && <p className="mt-1 text-sm break-words text-charcoal/65">{[!hasMakers(r) && r.date, detailsOf(r)].filter(Boolean).join(" · ")}</p>}
      </div>
      <EntryFiles resource={r} className="text-charcoal/75 sm:col-start-1 lg:col-start-3 lg:flex-col lg:pt-0.5" />
      {props.addressed && <Permalink resource={r} className="absolute top-3 right-0 sm:static sm:col-start-2 sm:row-start-1 lg:col-start-4" />}
    </li>
  );
}

/** Research: a bibliography. Each entry leads to its own page. */
export function BibliographyRow({ resource: r }: RowProps) {
  return (
    <li className="group relative flex items-start justify-between gap-6 border-t border-charcoal/15 py-8 sm:gap-12">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-forest">
          {typeOf(r)}
          {r.draft && <DraftMark />}
        </p>
        <Heading resource={r} className="mt-2 max-w-3xl text-2xl leading-snug sm:text-[1.75rem]">
          <Link href={r.href} prefetch={false} className={stretched}>
            <Text serif>{r.title}</Text>
          </Link>
        </Heading>
        {hasMakers(r) && (
          <p className="mt-3 max-w-3xl font-medium break-words">
            <Makers resource={r} />
          </p>
        )}
        {/* The year alone is the heading of the group already. */}
        {(r.publishedIn || (r.date && r.date !== String(r.year))) && (
          <p className="mt-1 max-w-3xl break-words text-charcoal/75">
            {r.publishedIn && (
              <em className="[&_:lang(bn)]:not-italic">
                <Text>{r.publishedIn}</Text>
              </em>
            )}
            {r.publishedIn && r.date && ", "}
            {r.date}
          </p>
        )}
        {r.summary && (
          <p className="mt-3 line-clamp-3 max-w-2xl leading-relaxed break-words text-charcoal/75">
            <Text>{r.summary}</Text>
          </p>
        )}
        <p className="mt-3 text-sm break-words text-charcoal/65">
          {[detailsOf(r), r.pdf && ["PDF", r.pdf.size].filter(Boolean).join(", "), !r.pdf && r.link && `On ${r.link.host}`].filter(Boolean).join(" · ")}
        </p>
      </div>
      {r.cover ? (
        <div className="mt-1 w-16 shrink-0 transition-transform duration-700 ease-editorial group-hover:-translate-y-1 sm:w-28">
          <ResourceCover resource={{ ...r, cover: { ...r.cover, alt: "" } }} sizes="7rem" />
        </div>
      ) : (
        <ArrowUpRight className="mt-9 hidden size-5 shrink-0 text-charcoal/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:block" aria-hidden="true" />
      )}
    </li>
  );
}

/** The columns of the catalogue on a wide screen, for its rows and for its headings. */
export const CATALOGUE = "lg:grid-cols-[minmax(0,1fr)_9rem_5.5rem_minmax(0,16rem)_2rem]";

/** Digital Library: a line of a catalogue. */
export function CatalogueRow(props: RowProps) {
  const { resource: r } = props;
  const { className, id } = place(props);
  const cell = "text-sm text-charcoal/75 lg:pt-1.5";
  const { language, ...rest } = r;
  const more = detailsOf(rest);
  return (
    <li id={id} className={`${className} grid gap-x-6 gap-y-2 py-5 sm:grid-cols-[minmax(0,1fr)_2rem] ${CATALOGUE}`}>
      <div className="min-w-0 pr-9 sm:pr-0">
        <Heading resource={r} className="text-xl leading-snug sm:text-[1.375rem]">
          <EntryLink resource={r} className={stretched}>
            <Text serif>{r.title}</Text>
          </EntryLink>
        </Heading>
        {hasMakers(r) && (
          <p className="mt-1.5 text-sm font-medium break-words text-charcoal/80">
            <Makers resource={r} />
          </p>
        )}
        {r.summary && (
          <p className="mt-1.5 max-w-2xl leading-relaxed break-words text-charcoal/75">
            <Text>{r.summary}</Text>
          </p>
        )}
        {more && <p className="mt-1.5 text-sm break-words text-charcoal/65">{more}</p>}
        {r.draft && (
          <p className="mt-2">
            <DraftMark />
          </p>
        )}
      </div>
      {/* In one line on a small screen, in columns on a wide one. */}
      <p className={`${cell} flex flex-wrap content-start gap-x-2 sm:col-start-1 lg:col-start-2`}>
        <span>{typeOf(r)}</span>
        {language && <span className="lg:hidden">· {detailsOf({ ...r, licence: undefined, subjects: [] })}</span>}
        {r.date && r.date !== String(r.year) && <span className="lg:basis-full">
          <span className="lg:hidden">· </span>
          {r.date}
        </span>}
      </p>
      <p className={`${cell} hidden lg:col-start-3 lg:block`}>{detailsOf({ ...r, licence: undefined, subjects: [] })}</p>
      <EntryFiles resource={r} className="text-charcoal/75 sm:col-start-1 lg:col-start-4 lg:pt-1" />
      {props.addressed && <Permalink resource={r} className="absolute top-3 right-0 sm:static sm:col-start-2 sm:row-start-1 lg:col-start-5" />}
    </li>
  );
}
