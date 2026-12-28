import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FileText, Play } from "lucide-react";
import { textLanguage } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { Titled } from "@/components/blog/meta";
import { ImageCaption } from "@/components/announcements/article-body";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import type { EditionPage } from "@/lib/cms/queries";
import { DraftMark, monthOf } from "./meta";

const LISTED = 5;
const row = "group flex items-baseline gap-4 border-b border-charcoal/15 py-3.5 transition-colors duration-300 hover:text-forest";

/** The newest edition, like the front page of a paper: its month, what it is about, and what is in it. */
export function LatestEdition({ edition: e }: { edition: EditionPage }) {
  const page = `/monthly-digest/${e.slug}`;
  const { cover, link, pdf, summary, title, video } = e;
  const people = e.credits.map(({ names }) => names).join(", ");
  return (
    <article className="grid gap-x-16 gap-y-10 border-t-2 border-forest pt-8 lg:grid-cols-2 lg:pt-10">
      <Reveal className="min-w-0">
        <p className="flex flex-wrap items-center gap-3 text-sm font-medium text-charcoal/75">
          Latest edition
          {e.draft && <DraftMark />}
        </p>
        <h2 className="mt-4 break-words">
          <Link href={page} className="transition-colors duration-300 hover:text-forest">
            <span className="block font-serif text-5xl leading-[1.05] font-light tracking-[-0.025em] sm:text-6xl xl:text-7xl">{monthOf(e)}</span>
            {(e.about || e.named) && (
              <span lang={e.named ? textLanguage(title) : undefined} className="mt-4 block font-serif text-2xl leading-snug tracking-tight sm:text-3xl">
                {e.named ? <Titled text={title} /> : e.about}
              </span>
            )}
          </Link>
        </h2>
        {summary && (
          <p lang={textLanguage(summary)} className="mt-6 line-clamp-6 max-w-xl leading-relaxed break-words text-charcoal/75">
            {summary}
          </p>
        )}
        {people && (
          <p className="mt-6 line-clamp-3 max-w-xl text-sm leading-relaxed break-words text-charcoal/70">
            <span className="font-medium text-charcoal">Contributors: </span>
            <span lang={textLanguage(people)}>{people}</span>
          </p>
        )}
        <div className="mt-9">
          <ButtonLink href={page}>Open this edition</ButtonLink>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="min-w-0">
        {cover && (
          <figure className="mb-8">
            <Image
              src={cover.src}
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              preload
              unoptimized={cover.unoptimized}
              sizes="(min-width: 1440px) 38rem, (min-width: 1024px) 44vw, 94vw"
              style={{ width: widthWithin(cover, "60vh") }}
              className="h-auto rounded-2xl bg-sage"
            />
            <ImageCaption credit={cover.credit} className="text-charcoal/65" />
          </figure>
        )}
        <h3 className="font-serif text-2xl tracking-tight">In this edition</h3>
        <ul className="mt-4 border-t border-charcoal/15">
          {video && (
            <li>
              <Link href={`${page}#video`} className={row}>
                <Play className="size-4 shrink-0 translate-y-0.5 text-forest" aria-hidden="true" />
                <span className="font-medium">Watch the video</span>
              </Link>
            </li>
          )}
          {(pdf || link) && (
            <li>
              <Link href={`${page}#read`} className={row}>
                <FileText className="size-4 shrink-0 translate-y-0.5 text-forest" aria-hidden="true" />
                <span className="min-w-0 font-medium break-words">{pdf ? "Read the PDF" : `Read on ${link!.host}`}</span>
                {pdf?.size && <span className="ml-auto shrink-0 text-sm text-charcoal/65">{pdf.size}</span>}
              </Link>
            </li>
          )}
          {e.articles.slice(0, LISTED).map(({ anchor, authors, title }, i) => (
            <li key={anchor}>
              <Link href={`${page}#${anchor}`} className={row}>
                <span aria-hidden="true" className="w-4 shrink-0 text-sm text-charcoal/65 tabular-nums">
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span lang={textLanguage(title)} className="block font-serif text-lg leading-snug break-words">
                    <Titled text={title} />
                  </span>
                  {authors && (
                    <span lang={textLanguage(authors)} className="mt-1 block text-sm break-words text-charcoal/70">
                      {authors}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
          {e.articles.length > LISTED && (
            <li>
              <Link href={`${page}#contents`} className={row}>
                <ArrowRight className="size-4 shrink-0 translate-y-0.5 text-forest" aria-hidden="true" />
                <span className="font-medium">
                  And {e.articles.length - LISTED} more {e.articles.length - LISTED === 1 ? "article" : "articles"}
                </span>
              </Link>
            </li>
          )}
        </ul>
      </Reveal>
    </article>
  );
}
