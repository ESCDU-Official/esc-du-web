import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { SmallCover } from "@/components/publications/cover";
import { countPhotographs } from "@/content/albums";
import type { AlbumSummary, IssueSummary, SiteDocument, SummitNeighbour, SummitPage } from "@/lib/cms/queries";
import { OtherSite, Words } from "./parts";
import { Rest } from "./rest";

/** Leads to the albums in the Gallery. Their covers keep their own shape. */
export function Albums({ albums }: { albums: AlbumSummary[] }) {
  return (
    <ul className="summit-albums">
      {albums.map(({ count, cover, dateLabel, href, id, language, title }) => (
        <li key={id} className="group relative min-w-0">
          {cover && (
            <div className="overflow-hidden rounded-lg bg-sage" style={{ aspectRatio: Math.max(1.2, Math.min(1.9, cover.width / cover.height)) }}>
              <Image
                src={cover.grid}
                alt=""
                width={cover.width}
                height={cover.height}
                unoptimized={cover.unoptimized}
                sizes={albums.length === 1 ? "(min-width: 1024px) 56vw, 92vw" : "(min-width: 768px) 46vw, 92vw"}
                className="size-full object-cover transition-transform duration-[1.2s] ease-editorial motion-safe:group-hover:scale-[1.02]"
              />
            </div>
          )}
          <div>
            <h3 lang={language} className="mt-4 font-serif text-2xl leading-snug tracking-tight break-words">
              <Link href={href} className="after:absolute after:inset-0">
                <span className="summit-underline">{title}</span>
              </Link>
            </h3>
            <p className="mt-1 text-sm text-charcoal/75">{[dateLabel, countPhotographs(count)].filter(Boolean).join(" · ")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const rule = "border-t border-charcoal/20";

export function Library({ documents, publications }: { documents: SiteDocument[]; publications: IssueSummary[] }) {
  const rows = (some: SiteDocument[]) => (
    <ul className="border-b border-charcoal/20">
      {some.map(({ href, size, title }) => (
        <li key={href} className={rule}>
          <a href={href} target="_blank" rel="noopener" className="group flex items-start gap-4 py-5 transition-colors duration-300 hover:text-forest">
            <FileText className="mt-1 size-5 shrink-0 text-forest" aria-hidden="true" />
            <Words text={title} className="min-w-0 flex-1 font-serif text-xl leading-snug break-words" />
            <span className="shrink-0 pt-1 text-sm text-charcoal/75">{["PDF", size].filter(Boolean).join(", ")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={documents.length && publications.length ? "grid gap-x-16 gap-y-14 lg:grid-cols-2" : "max-w-4xl"}>
      {documents.length > 0 && (
        <div className="min-w-0">
          {publications.length > 0 && <h3 className="mb-5 font-serif text-2xl tracking-tight">Documents</h3>}
          {documents.length <= 10 ? (
            rows(documents)
          ) : (
            <>
              {rows(documents.slice(0, 8))}
              <Rest label={`Show all ${documents.length} documents`}>{rows(documents.slice(8))}</Rest>
            </>
          )}
        </div>
      )}
      {publications.length > 0 && (
        <div className="min-w-0">
          <h3 className="mb-5 font-serif text-2xl tracking-tight">Publications presented here</h3>
          <ul className="border-b border-charcoal/20">
            {publications.map(({ cover, date, href, id, theme, title }) => (
              <li key={id} className={`group relative flex gap-6 py-6 ${rule}`}>
                <SmallCover cover={cover} />
                <div className="min-w-0">
                  <p className="font-serif text-xl leading-snug tracking-tight break-words">
                    <Link href={href} className="after:absolute after:inset-0">
                      <span className="summit-underline">{title}</span>
                    </Link>
                  </p>
                  {theme && theme !== title && <Words as="p" text={theme} className="mt-1.5 break-words text-charcoal/80 italic [&:lang(bn)]:not-italic" />}
                  {date && <p className="mt-1.5 text-sm text-charcoal/75">{date}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Press({ press }: Pick<SummitPage, "press">) {
  const rows = (some: SummitPage["press"]) => (
    <ul className="border-b border-charcoal/20">
      {some.map(({ dateLabel, outlet, title, url }, i) => (
        <li key={i} className={`grid gap-x-10 gap-y-1 py-5 sm:grid-cols-[13rem_minmax(0,1fr)] ${rule}`}>
          <p className="text-sm text-charcoal/75 sm:pt-1.5">
            {outlet && <Words text={outlet} className="block font-medium break-words text-charcoal" />}
            {dateLabel}
          </p>
          {url ? (
            <OtherSite href={url}>
              <Words serif text={title} className="font-serif text-xl leading-snug font-normal" />
            </OtherSite>
          ) : (
            <Words as="p" serif text={title} className="font-serif text-xl leading-snug break-words" />
          )}
        </li>
      ))}
    </ul>
  );
  if (press.length <= 10) return rows(press);
  return (
    <>
      {rows(press.slice(0, 8))}
      <Rest label={`Show all ${press.length} reports`}>{rows(press.slice(8))}</Rest>
    </>
  );
}

/** Under the headings and in the order of the editor, all at one size. A logo is shown whole, on white, with the name in words. */
export function Partners({ partners }: Pick<SummitPage, "partners">) {
  return (
    <div className="space-y-12">
      {partners.map(({ heading, partners: group }, i) => (
        <section key={i} className={partners.some((one) => one.heading) ? "grid gap-x-12 gap-y-5 lg:grid-cols-[13rem_minmax(0,1fr)]" : ""}>
          {heading ? <Words as="h3" text={heading} className="font-serif text-2xl leading-snug tracking-tight break-words" /> : partners.length > 1 && <span className="hidden lg:block" />}
          <ul className="summit-partners">
            {group.map(({ logo, name, url }, j) => (
              <li key={j} className="relative">
                {logo && (
                  <span className="relative block h-20 w-full">
                    <Image src={logo.src} alt="" fill unoptimized={logo.unoptimized} sizes="12rem" className="object-contain" />
                  </span>
                )}
                <span className={`block text-center break-words ${logo ? "text-sm text-charcoal/80" : "font-serif text-xl leading-snug"}`}>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0">
                      <Words text={name} />
                      <span className="sr-only"> (opens in a new tab)</span>
                      <ArrowUpRight className="ml-1 inline size-3.5 text-charcoal/60" aria-hidden="true" />
                    </a>
                  ) : (
                    <Words text={name} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The published editions before and after this one. Years without a Summit are simply not there. */
export function Neighbours({ earlier, later }: { earlier?: SummitNeighbour; later?: SummitNeighbour }) {
  return (
    <nav aria-label="Other editions" className="border-t border-charcoal/15 bg-atmosphere-light">
      <div className="container-x grid gap-x-10 gap-y-12 py-20 sm:grid-cols-2 sm:py-24">
        {[
          { label: "Earlier edition", other: earlier },
          { label: "Later edition", other: later },
        ].map(({ label, other }, i) =>
          other ? (
            <Link key={label} href={other.href} className={`group min-w-0 ${i ? "sm:col-start-2 sm:text-right" : ""}`}>
              <span className="text-sm text-charcoal/75">{label}</span>
              <span className="summit-other-year">{other.year}</span>
              <span className="mt-3 block font-medium">{other.title}</span>
              {other.theme && <Words text={other.theme} className="mt-1 block text-sm break-words text-charcoal/75" />}
            </Link>
          ) : null,
        )}
        <p className="sm:col-span-2">
          <Link href="/summits" className="py-1 font-medium text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest">
            All about the Bangladesh Economics Summit
          </Link>
        </p>
      </div>
    </nav>
  );
}
