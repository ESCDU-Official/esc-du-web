import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion/reveal";
import { PrintedCover } from "@/components/publications/cover";
import { IssueList } from "@/components/publications/issue-list";
import { ReadingActions } from "@/components/publications/reading";
import { SeriesBand, SeriesKind } from "@/components/publications/series-band";
import { ButtonLink } from "@/components/ui/button";
import { isSeries, publicationSeries, seriesKeys } from "@/content/publications";
import { getIssues, getSeries } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

type Props = PageProps<"/publications/[series]">;

export const generateStaticParams = () => seriesKeys.map((series) => ({ series }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { series } = await params;
  if (!isSeries(series)) return { title: "Page not found", robots: { index: false } };
  const [texts, [latest]] = await Promise.all([getSeries(), getIssues(series)]);
  const { about, name, short } = publicationSeries[series];
  return {
    title: short === name ? name : `${name} (${short})`,
    description: texts[series].description ?? about,
    ...(await pageTags(`/publications/${series}`, latest?.cover.photo)),
  };
}

/** A series: what it is, its latest volume, and all of them. */
export default async function SeriesPage({ params }: Props) {
  const { series } = await params;
  if (!isSeries(series)) notFound();
  const [texts, issues] = await Promise.all([getSeries(), getIssues(series)]);
  const { about: fallback, name, short } = publicationSeries[series];
  const { about, description = fallback, issn } = texts[series];
  const [latest] = issues;

  return (
    <>
      <SeriesBand series={series} labelledBy="page-title" className="pt-40 pb-20 sm:pt-48 sm:pb-28">
        <Reveal>
          <SeriesKind series={series} href="/publications" label="Publications" />
          <h1
            id="page-title"
            className={`mt-6 max-w-5xl font-serif leading-[1.04] font-light tracking-[-0.025em] text-balance break-words ${short === name ? "text-5xl sm:text-7xl lg:text-8xl" : "text-4xl sm:text-6xl lg:text-7xl"}`}
          >
            {name}
          </h1>
          <p lang={languageOf(description)} className="mt-8 max-w-2xl text-lg leading-relaxed break-words text-ivory/80">
            {description}
          </p>
          {issn && <p className="mt-5 text-sm text-ivory/75">ISSN {issn}</p>}
        </Reveal>

        {latest && (
          <Reveal delay={0.1} className="mt-16 grid items-center gap-x-14 gap-y-10 border-t border-ivory/20 pt-14 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
            <Link href={latest.href} tabIndex={-1} aria-hidden="true" className="block w-full max-w-60 md:max-w-none">
              <PrintedCover cover={latest.cover} preload sizes="(min-width: 768px) 17rem, 15rem" />
            </Link>
            <div className="min-w-0">
              <p className="text-sm text-ivory/75">Latest volume{latest.date && `, ${latest.date}`}</p>
              <h2 className="mt-3 font-serif text-4xl tracking-tight tabular-nums sm:text-5xl">
                <Link href={latest.href} className="underline decoration-ivory/30 decoration-1 underline-offset-8 transition-colors duration-300 hover:decoration-ivory">
                  Volume {latest.volume}
                </Link>
              </h2>
              {latest.theme && (
                <p lang={languageOf(latest.theme)} className="mt-4 max-w-2xl font-serif text-2xl leading-snug break-words italic [&:lang(bn)]:not-italic">
                  {latest.theme}
                </p>
              )}
              {latest.summary && (
                <p lang={languageOf(latest.summary)} className="mt-5 max-w-xl leading-relaxed break-words text-ivory/80">
                  {latest.summary}
                </p>
              )}
              <div className="mt-8">
                <ReadingActions issue={latest} />
              </div>
            </div>
          </Reveal>
        )}
      </SeriesBand>

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-20 sm:py-28">
        <div className="container-x">
          <section aria-labelledby="archive-title">
            <h2 id="archive-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
              All volumes
            </h2>
            {issues.length ? (
              <div className="mt-10">
                <IssueList issues={issues} label={`Volumes of ${short}, the latest first`} />
              </div>
            ) : (
              <p className="mt-8 max-w-xl border-l-2 border-crimson pl-5 leading-relaxed text-charcoal/70">
                The volumes of {short} will be listed here as they are added to the website.
              </p>
            )}
          </section>
          {about && (
            <section aria-labelledby="about-title" className="mt-20 max-w-[44rem]">
              <h2 id="about-title" className="font-serif text-3xl tracking-tight">
                About {short}
              </h2>
              <p lang={languageOf(about)} className="mt-5 leading-relaxed break-words whitespace-pre-line text-charcoal/75">
                {about}
              </p>
            </section>
          )}
          <div className="mt-14">
            <ButtonLink href="/publications" variant="outline">
              Back to all publications
            </ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
