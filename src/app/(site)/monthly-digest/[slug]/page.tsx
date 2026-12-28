import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Prose, textLanguage } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { ImageCaption } from "@/components/announcements/article-body";
import { Titled } from "@/components/blog/meta";
import { References } from "@/components/blog/reader-body";
import { BackToList, ReadingProgress, ShareArticle } from "@/components/blog/reading-tools";
import { ArticleIndex, Contributors, EditionArticle, EditionNeighbours } from "@/components/digest/edition-parts";
import { DraftMark, monthOf } from "@/components/digest/meta";
import { VideoPlayer } from "@/components/media/video-player";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { ReadingActions } from "@/components/publications/reading";
import { Eyebrow } from "@/components/ui/section-heading";
import { contentLanguages } from "@/content/publications";
import { site } from "@/content/site";
import { getEdition, getEditions, getMovedEdition, type EditionPage } from "@/lib/cms/queries";
import { shareImages } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";
import { dayLabel } from "@/lib/event-times";

type Props = PageProps<"/monthly-digest/[slug]">;

// Built on the first visit, then kept until something is published.
export const generateStaticParams = () => [];

async function find({ params }: Props) {
  const { slug } = await params;
  // Anything else cannot be an edition, so the database is not asked.
  if (!/^\d{4}-(0[1-9]|1[0-2])(-[a-z]+)?$/.test(slug)) return null;
  const edition = await getEdition(slug);
  if (edition) return edition;
  // The month or the type was corrected. Not a permanent redirect: browsers would
  // keep it even after the edition that really has this address is added.
  const moved = await getMovedEdition(slug);
  if (moved) redirect(`/monthly-digest/${moved}`);
  return null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const edition = await find(props);
  if (!edition) return { title: "Page not found", robots: { index: false } };
  const { authors, description, image, title } = edition.seo;
  const share = shareImages(image);
  return {
    title,
    description,
    authors: authors.map((name) => ({ name })),
    alternates: { canonical: `/monthly-digest/${edition.slug}` },
    openGraph: { ...share.openGraph, type: "article", title, description, publishedTime: edition.publishedOn, locale: edition.language === "bn" ? "bn_BD" : "en_US" },
    twitter: share.twitter,
  };
}

/** For search engines. Addresses are left out: they must be complete, and the website has no final one yet. */
function structuredData({ articles, language, publishedOn, seo, title }: EditionPage) {
  const people = (names: string[]) => names.map((name) => ({ "@type": "Person", name }));
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "PublicationIssue",
    name: title,
    description: seo.description,
    datePublished: publishedOn,
    inLanguage: language === "mixed" ? ["en", "bn"] : language,
    isPartOf: { "@type": "Periodical", name: "ESC Monthly Digest" },
    publisher: { "@type": "Organization", name: `${site.name}, ${site.university}` },
    contributor: seo.contributors.length ? people(seo.contributors) : undefined,
    hasPart: articles.length ? articles.map((article) => ({ "@type": "Article", headline: article.title })) : undefined,
  }).replace(/</g, "\\u003c");
}

export default async function EditionPageView(props: Props) {
  const edition = await find(props);
  if (!edition) notFound();
  const { about, articles, cover, credits, language, link, pdf, publishedOn, references, summary, title, video } = edition;
  const { editions } = await getEditions();
  const at = editions.findIndex(({ slug }) => slug === edition.slug);
  const month = monthOf(edition);
  const facts = [title.includes(month) ? undefined : month, edition.named ? about : undefined, contentLanguages[language], publishedOn && `First published ${dayLabel(publishedOn)}`].filter(Boolean);
  const written = articles.length > 0 || credits.length > 0 || references.length > 0;
  const tools = (
    <>
      <BackToList page="/monthly-digest" className="inline-flex items-center gap-2 text-sm font-medium text-forest hover:underline hover:underline-offset-4">
        All editions
      </BackToList>
      <ShareArticle inRow={!written} noun="edition" title={title} />
    </>
  );

  const content = (
    <div className="bg-atmosphere-light border-b border-charcoal/10 pt-36 pb-24 sm:pt-44 sm:pb-32">
      <div className="container-x">
        <header>
          <Reveal>
            <Eyebrow>
              <Link href="/monthly-digest" className="transition-colors duration-300 hover:text-forest">
                Monthly Digest
              </Link>
            </Eyebrow>
          </Reveal>
          <h1
            id="page-title"
            lang={textLanguage(title)}
            className="mt-6 max-w-5xl font-serif text-4xl leading-[1.1] font-light tracking-[-0.025em] text-balance break-words sm:text-5xl lg:text-6xl"
          >
            {/* The word-by-word reveal clips Bangla vowel signs, so a title with any Bangla simply fades in. */}
            {languageOf(title) ? (
              <Reveal delay={0.1}>
                <Titled text={title} />
              </Reveal>
            ) : (
              <RevealWords text={title} delay={0.1} stagger={0.03} />
            )}
          </h1>
          <Reveal delay={0.16}>
            <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-charcoal/70">
              {edition.draft && (
                <li>
                  <DraftMark />
                </li>
              )}
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            {summary && <Prose text={summary} className="mt-7 max-w-3xl text-lg leading-relaxed text-charcoal/80" />}
          </Reveal>
        </header>

        {video && (
          <section id="video" aria-label="Video" className="mt-12 max-w-5xl scroll-mt-28">
            <VideoPlayer id={video} title={title} poster={cover && { alt: cover.alt, height: cover.height, src: cover.src, unoptimized: cover.unoptimized, width: cover.width }} />
            {cover?.credit && <ImageCaption credit={cover.credit} className="text-charcoal/65" />}
          </section>
        )}
        {!video && cover && (
          <figure className="mt-12">
            <Image
              src={cover.src}
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              preload
              sizes="(min-width: 1440px) 83rem, 94vw"
              unoptimized={cover.unoptimized}
              style={{ width: widthWithin(cover, "72vh") }}
              className="h-auto rounded-2xl bg-sage"
            />
            <ImageCaption credit={cover.credit} className="text-charcoal/65" />
          </figure>
        )}
        {(pdf || link) && (
          <section id="read" aria-label="PDF and links" className="mt-10 scroll-mt-28">
            <ReadingActions issue={{ link, pdf, title }} on="light" />
          </section>
        )}

        {written ? (
          <div className="mt-14 grid gap-x-12 gap-y-12 lg:mt-16 lg:grid-cols-[11rem_minmax(0,44rem)] xl:gap-x-20">
            <aside aria-label="Edition tools" className="order-last lg:order-none">
              <div className="flex flex-col gap-5 border-t border-charcoal/15 pt-5 lg:sticky lg:top-32">{tools}</div>
            </aside>
            <div className="min-w-0">
              <ArticleIndex articles={articles} />
              {articles.length > 0 && (
                <div>
                  {articles.map((article, i) => (
                    <EditionArticle key={article.anchor} article={article} number={i + 1} of={articles.length} />
                  ))}
                </div>
              )}
              <Contributors credits={credits} />
              <References references={references} />
            </div>
          </div>
        ) : (
          <aside aria-label="Edition tools" className="mt-14 flex max-w-5xl flex-col gap-x-10 gap-y-4 border-t border-charcoal/15 pt-5 lg:flex-row lg:items-baseline">
            {tools}
          </aside>
        )}

        <EditionNeighbours earlier={at < 0 ? undefined : editions[at + 1]} later={at < 0 ? undefined : editions[at - 1]} />
      </div>
    </div>
  );

  return (
    <>
      {!edition.preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(edition) }} />}
      {articles.length ? <ReadingProgress>{content}</ReadingProgress> : content}
    </>
  );
}
