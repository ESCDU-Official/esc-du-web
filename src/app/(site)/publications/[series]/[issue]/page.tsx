import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ArticleBody } from "@/components/announcements/article-body";
import { Reveal } from "@/components/motion/reveal";
import { PrintedCover } from "@/components/publications/cover";
import { ReadingActions } from "@/components/publications/reading";
import { SeriesBand, SeriesKind } from "@/components/publications/series-band";
import { ButtonLink } from "@/components/ui/button";
import { isSeries, pagesLabel, publicationSeries } from "@/content/publications";
import { getIssue, getIssues, getMovedIssue, getSeries } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

type Props = PageProps<"/publications/[series]/[issue]">;

// Built on the first visit, then kept until something is published.
export const generateStaticParams = () => [];

async function find({ params }: Props) {
  const { issue: volume, series } = await params;
  // Anything else cannot be an issue, so the database is not asked.
  if (!isSeries(series) || !/^volume-[1-9]\d{0,2}$/.test(volume)) return null;
  const address = `${series}/${volume}`;
  const issue = await getIssue(address);
  if (issue) return issue;
  // The volume number was corrected. Not a permanent redirect: browsers would
  // keep it even after the volume that really has this number is added.
  const moved = await getMovedIssue(address);
  if (moved) redirect(`/publications/${moved}`);
  return null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const issue = await find(props);
  if (!issue) return { title: "Page not found", robots: { index: false } };
  const { description, image, title } = issue.seo;
  return { title, description, ...(await pageTags(issue.href, image)) };
}

export default async function IssuePage(props: Props) {
  const issue = await find(props);
  if (!issue) notFound();
  const { articles, credits, date, series, theme, volume } = issue;
  const { kind, short } = publicationSeries[series];
  const [texts, issues] = await Promise.all([getSeries(), getIssues(series)]);
  const at = issues.findIndex(({ id }) => id === issue.id);
  const neighbours = [
    { label: "Earlier volume", other: at < 0 ? undefined : issues[at + 1], icon: ArrowLeft },
    { label: "Later volume", other: issues[at - 1], icon: ArrowRight },
  ];
  // A magazine is known by its theme, a journal by its volume.
  const led = kind === "Magazine" && theme;
  const facts = [
    { label: "Published", value: date },
    { label: "Language", value: issue.language },
    { label: "ISSN", value: texts[series].issn },
  ].filter((fact) => fact.value);

  return (
    <article aria-labelledby="page-title">
      <SeriesBand series={series} labelledBy="page-title" className="pt-40 pb-20 sm:pt-48 sm:pb-28">
        <div className="grid items-start gap-x-16 gap-y-12 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <Reveal className="min-w-0">
            <SeriesKind series={series} href={`/publications/${series}`} label={short} />
            <h1
              id="page-title"
              lang={led ? languageOf(led) : undefined}
              className="mt-6 font-serif text-[length:min(2.25rem,11.25vw)] leading-[1.08] font-light tracking-[-0.025em] text-balance break-words sm:text-6xl lg:text-7xl"
            >
              {led || `Volume ${volume}`}
            </h1>
            {led ? (
              <p className="mt-5 font-serif text-2xl tabular-nums">Volume {volume}</p>
            ) : (
              theme && (
                <p lang={languageOf(theme)} className="mt-5 max-w-2xl font-serif text-2xl leading-snug break-words italic [&:lang(bn)]:not-italic">
                  {theme}
                </p>
              )
            )}
            {issue.draft && (
              <p className="mt-6">
                <span className="rounded-full bg-ivory px-3 py-1 text-xs font-medium text-charcoal">Draft</span>
              </p>
            )}
            {issue.summary && (
              <p lang={languageOf(issue.summary)} className="mt-7 max-w-2xl text-lg leading-relaxed break-words text-ivory/80">
                {issue.summary}
              </p>
            )}
            {facts.length > 0 && (
              <dl className="mt-9 flex flex-wrap gap-x-12 gap-y-5 border-t border-ivory/20 pt-6">
                {facts.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-sm text-ivory/75">{label}</dt>
                    <dd className="mt-1 font-serif text-xl">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-9">
              <ReadingActions issue={issue} />
            </div>
          </Reveal>
          <div className="order-first w-full max-w-60 md:order-none md:max-w-none">
            <PrintedCover cover={issue.cover} preload sizes="(min-width: 1024px) 22rem, (min-width: 768px) 18rem, 15rem" />
          </div>
        </div>
      </SeriesBand>

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-20 sm:py-28">
        <div className="container-x">
          {issue.archive && (
            <p className="mb-16 max-w-xl border-l-2 border-crimson pl-5 leading-relaxed text-charcoal/70">
              Archive record. Some details of this volume are not known, and are left out here.
            </p>
          )}

          {articles.length > 0 && (
            <section aria-labelledby="contents-title" className="mb-20">
              <h2 id="contents-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
                In this volume
              </h2>
              <ol className="mt-10 max-w-5xl border-t border-charcoal/15">
                {articles.map(({ authors, pages, title }, i) => (
                  <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-b border-charcoal/15 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-x-6">
                    <span aria-hidden="true" className="pt-1 text-sm text-charcoal/65 tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h3 lang={languageOf(title)} className="font-serif text-xl leading-snug break-words">
                        {title}
                      </h3>
                      {authors && (
                        <p lang={languageOf(authors)} className="mt-1 text-sm break-words text-charcoal/70">
                          {authors}
                        </p>
                      )}
                    </div>
                    {pages && <span className="col-start-2 mt-1 text-sm text-charcoal/65 tabular-nums sm:col-start-3">{pagesLabel(pages)}</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {issue.body && (
            <section aria-labelledby="about-title" className="mb-20 max-w-[44rem]">
              <h2 id="about-title" className="font-serif text-3xl tracking-tight">
                About this volume
              </h2>
              <div className="mt-6">
                <ArticleBody body={issue.body} preview={issue.preview} />
              </div>
            </section>
          )}

          {credits.length > 0 && (
            <section aria-labelledby="credits-title" className="mb-20">
              <h2 id="credits-title" className="font-serif text-3xl tracking-tight">
                Credits
              </h2>
              <dl className="mt-6 grid max-w-5xl gap-x-12 gap-y-6 sm:grid-cols-2">
                {credits.map(({ names, role }, i) => (
                  <div key={i} className="min-w-0">
                    <dt lang={languageOf(role)} className="text-sm break-words text-charcoal/65">
                      {role}
                    </dt>
                    <dd lang={languageOf(names)} className="mt-1 leading-relaxed break-words">
                      {names}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {neighbours.some(({ other }) => other) && (
            <nav aria-label="Neighbouring volumes" className="grid grid-cols-2 gap-6 border-y border-charcoal/15 py-8">
              {neighbours.map(({ icon: Icon, label, other }, i) =>
                other ? (
                  <Link key={label} href={other.href} className={`group min-w-0 ${i ? "col-start-2 text-right" : ""}`}>
                    <span className={`flex items-center gap-2 text-sm text-charcoal/65 ${i ? "flex-row-reverse" : ""}`}>
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {label}
                    </span>
                    <span className="mt-2 block font-serif text-2xl tracking-tight tabular-nums transition-colors duration-300 group-hover:text-forest sm:text-3xl">
                      Volume {other.volume}
                    </span>
                    {other.theme && (
                      <span lang={languageOf(other.theme)} className="mt-1 line-clamp-2 text-sm break-words text-charcoal/70">
                        {other.theme}
                      </span>
                    )}
                  </Link>
                ) : null,
              )}
            </nav>
          )}

          <div className="mt-14">
            <ButtonLink href={`/publications/${series}`} variant="outline">
              All volumes of {short}
            </ButtonLink>
          </div>
        </div>
      </div>
    </article>
  );
}
