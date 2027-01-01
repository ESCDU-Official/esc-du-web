import type { Metadata } from "next";
import Link from "next/link";
import { CurveMotif, RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { PrintedCover } from "@/components/publications/cover";
import { readingNote } from "@/components/publications/reading";
import { SeriesBand, SeriesKind } from "@/components/publications/series-band";
import { ButtonLink, TextLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import { publicationSeries, seriesKeys } from "@/content/publications";
import { pageIntros } from "@/content/site";
import { getIssues, getSeries } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

const intro = pageIntros.publications;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Publications",
  description: intro.description,
  ...(await pageTags("/publications")),
});

/** The two series, each in its own colour with its latest volume. */
export default async function PublicationsPage() {
  const [texts, ...lists] = await Promise.all([getSeries(), ...seriesKeys.map(getIssues)]);
  return (
    <>
      <section aria-labelledby="page-title" className="bg-atmosphere-light relative overflow-hidden pt-40 pb-20 sm:pt-48 sm:pb-28">
        <div className="container-x relative">
          <Reveal>
            <Eyebrow>{intro.eyebrow}</Eyebrow>
          </Reveal>
          <h1
            id="page-title"
            className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl"
          >
            <RevealWords text={intro.title} delay={0.1} />
          </h1>
          <CurveMotif className="pointer-events-none absolute top-0 right-[4vw] hidden w-44 opacity-80 lg:block" />
          <Reveal delay={0.16}>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal/70">{intro.description}</p>
          </Reveal>
        </div>
      </section>

      {seriesKeys.map((series, i) => {
        const { about, name, short } = publicationSeries[series];
        const [latest] = lists[i];
        const description = texts[series].description ?? about;
        return (
          <SeriesBand key={series} series={series} labelledBy={`${series}-title`} className="py-20 sm:py-28">
            <div className="grid items-center gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <Reveal className="min-w-0">
                <SeriesKind series={series} />
                <h2 id={`${series}-title`} className="mt-5 max-w-2xl font-serif text-[length:min(2.25rem,11.25vw)] leading-[1.08] font-light tracking-[-0.02em] text-balance sm:text-6xl">
                  {name}
                </h2>
                <p lang={languageOf(description)} className="mt-6 max-w-xl leading-relaxed break-words text-ivory/80">
                  {description}
                </p>
                <div className="mt-10">
                  <ButtonLink href={`/publications/${series}`} variant="ghost">
                    {latest ? `All volumes of ${short}` : `About ${short}`}
                  </ButtonLink>
                </div>
              </Reveal>
              {latest && (
                <Reveal delay={0.1} className="grid min-w-0 grid-cols-[minmax(0,min(11rem,52%))_minmax(0,1fr)] items-end gap-6 sm:gap-8">
                  <Link href={latest.href} tabIndex={-1} aria-hidden="true" className="block">
                    <PrintedCover cover={latest.cover} sizes="11rem" small />
                  </Link>
                  <div className="min-w-0">
                    <p className="text-sm text-ivory/75">Latest volume</p>
                    <h3 className="mt-2 font-serif text-3xl tracking-tight break-words tabular-nums">
                      <Link href={latest.href} className="underline decoration-ivory/30 underline-offset-8 transition-colors duration-300 hover:decoration-ivory">
                        Volume {latest.volume}
                      </Link>
                    </h3>
                    {latest.theme && (
                      <p lang={languageOf(latest.theme)} className="mt-3 line-clamp-4 font-serif text-lg leading-snug break-words italic [&:lang(bn)]:not-italic">
                        {latest.theme}
                      </p>
                    )}
                    <p className="mt-3 text-sm break-words text-ivory/75">
                      {latest.date && <span className="block">{latest.date}</span>}
                      {readingNote(latest)}
                    </p>
                  </div>
                </Reveal>
              )}
            </div>
          </SeriesBand>
        );
      })}

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-14">
        <div className="container-x">
          <TextLink href="/" className="text-forest">
            Back to the homepage
          </TextLink>
        </div>
      </div>
    </>
  );
}
