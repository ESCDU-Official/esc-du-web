import Link from "next/link";
import { ArrowLeft, ArrowRight, Link2 } from "lucide-react";
import { textLanguage } from "@/components/about/prose";
import { Titled } from "@/components/blog/meta";
import { Notes, ReaderBody, References } from "@/components/blog/reader-body";
import { articleText } from "@/content/blog";
import type { DigestArticle, EditionPage, EditionSummary } from "@/lib/cms/queries";
import { monthOf, nameWithinMonth } from "./meta";

const heading = "font-serif text-2xl tracking-tight";

/** The articles of an edition with several, as a way into the page. */
export function ArticleIndex({ articles }: { articles: DigestArticle[] }) {
  if (articles.length < 2) return null;
  return (
    <nav aria-labelledby="contents" className="mb-14">
      <h2 id="contents" className={`${heading} scroll-mt-28`}>
        In this edition
      </h2>
      <ol className="mt-4 border-t border-charcoal/15">
        {articles.map(({ anchor, authors, title }, i) => (
          <li key={anchor}>
            <a href={`#${anchor}`} className="flex items-baseline gap-4 border-b border-charcoal/15 py-3.5 transition-colors duration-300 hover:text-forest">
              <span aria-hidden="true" className="w-5 shrink-0 text-sm text-charcoal/65 tabular-nums">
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
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** One written piece. Its address on the page never changes, so it can be shared by itself. */
export function EditionArticle({ article: a, number, of }: { article: DigestArticle; number: number; of: number }) {
  const { anchor, authors, minutes, summary, title } = a;
  const within = { anchor, name: title };
  return (
    <article id={anchor} aria-labelledby={`${anchor}-title`} lang={a.language ?? textLanguage(articleText(a.body))} className="scroll-mt-28 border-t-2 border-forest pt-8 not-first:mt-20">
      <p lang="en" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-charcoal/65">
        {of > 1 && (
          <span>
            Article {number} of {of}
          </span>
        )}
        {minutes > 0 && <span>{minutes} min read</span>}
        <a href={`#${anchor}`} className="inline-flex items-center gap-1.5 py-1 font-medium text-forest hover:underline hover:underline-offset-4">
          <Link2 className="size-4" aria-hidden="true" />
          Link to this article
        </a>
      </p>
      <h2 id={`${anchor}-title`} lang={textLanguage(title)} className="mt-4 font-serif text-3xl leading-[1.15] tracking-tight text-balance break-words sm:text-4xl">
        <Titled text={title} />
      </h2>
      {authors && (
        <p lang={textLanguage(authors)} className="mt-4 font-medium break-words">
          {authors}
        </p>
      )}
      {summary && (
        <p lang={textLanguage(summary)} className="mt-4 text-lg leading-relaxed break-words text-charcoal/75">
          {summary}
        </p>
      )}
      <div className="mt-8">
        <ReaderBody article={a} within={within} />
      </div>
      <Notes body={a.body} within={within} />
      <References references={a.references} within={within} />
    </article>
  );
}

/** Everyone who is named, in the order of the CMS. Older editions name people without saying what they did. */
export function Contributors({ credits }: Pick<EditionPage, "credits">) {
  if (!credits.length) return null;
  return (
    <section aria-labelledby="contributors-title" className="border-t border-charcoal/15 pt-8 not-first:mt-14">
      <h2 id="contributors-title" className={heading}>
        Contributors
      </h2>
      <dl className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {credits.map(({ names, role }, i) => (
          <div key={i} className={role ? "min-w-0" : "min-w-0 sm:col-span-2"}>
            <dt lang={role ? textLanguage(role) : undefined} className={role ? "text-sm break-words text-charcoal/70" : "sr-only"}>
              {role ?? "Names"}
            </dt>
            <dd lang={textLanguage(names)} className={`leading-relaxed break-words ${role ? "mt-1" : ""}`}>
              {names}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The editions before and after this one, among those that are published. */
export function EditionNeighbours({ earlier, later }: { earlier?: EditionSummary; later?: EditionSummary }) {
  if (!earlier && !later) return null;
  return (
    <nav aria-label="Neighbouring editions" className="mt-20 grid grid-cols-2 gap-6 border-y border-charcoal/15 py-8">
      {[
        { icon: ArrowLeft, label: "Earlier edition", other: earlier },
        { icon: ArrowRight, label: "Later edition", other: later },
      ].map(({ icon: Icon, label, other }, i) =>
        other ? (
          <Link key={label} href={`/monthly-digest/${other.slug}`} className={`group min-w-0 ${i ? "col-start-2 text-right" : ""}`}>
            <span className={`flex items-center gap-2 text-sm text-charcoal/65 ${i ? "flex-row-reverse" : ""}`}>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </span>
            <span className="mt-2 block font-serif text-2xl tracking-tight transition-colors duration-300 group-hover:text-forest sm:text-3xl">{monthOf(other)}</span>
            {(other.named || other.edition !== "general") && (
              <span lang={textLanguage(nameWithinMonth(other))} className="mt-1 line-clamp-2 text-sm break-words text-charcoal/70">
                {nameWithinMonth(other)}
              </span>
            )}
          </Link>
        ) : null,
      )}
    </nav>
  );
}
