import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { textLanguage } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { ImageCaption } from "@/components/announcements/article-body";
import { DocumentList } from "@/components/announcements/document-list";
import { Authors } from "@/components/blog/authors";
import { ArticleMeta, Byline, Titled } from "@/components/blog/meta";
import { Notes, ReaderBody, References } from "@/components/blog/reader-body";
import { BackToList, ReadingProgress, ShareArticle } from "@/components/blog/reading-tools";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { Eyebrow } from "@/components/ui/section-heading";
import { blogTopics } from "@/content/blog";
import { getArticle, getMoreArticles, type ArticlePage } from "@/lib/cms/queries";
import { absolute } from "@/lib/site-url";
import { center, jsonLd } from "@/lib/structured-data";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

type Props = PageProps<"/blog/[slug]">;

// Each page is built on its first visit, then kept until content is published again.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  if (!article) return { title: "Page not found", robots: { index: false } };
  const { description, image, title } = article.seo;
  const share = await pageTags(`/blog/${article.slug}`, image);
  return {
    title,
    description,
    authors: article.authors.map((name) => ({ name })),
    ...share,
    // No date of change is given: the CMS also saves when nothing changes for readers.
    openGraph: { ...share.openGraph, type: "article", title, description, publishedTime: article.date, locale: article.language === "bn" ? "bn_BD" : "en_US" },
  };
}

/** For search engines. */
const structuredData = ({ date, language, photo, seo, slug, title, topic, writers }: ArticlePage) =>
  jsonLd({
    "@type": "BlogPosting",
    headline: title,
    url: absolute(`/blog/${slug}`),
    image: absolute((photo ?? seo.image)?.src),
    description: seo.description,
    datePublished: date,
    inLanguage: language,
    articleSection: topic && blogTopics[topic],
    author: writers.map(({ name, profile }) => ({ "@type": "Person", name, url: profile })),
    publisher: center,
  });

export default async function ArticlePageView({ params }: Props) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();
  const { authors, documents, language, photo, summary, title } = article;
  const more = await getMoreArticles(article);

  return (
    <>
      {!article.preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(article) }} />}
      <ReadingProgress>
        <article lang={language} aria-labelledby="page-title" className="bg-atmosphere-light border-b border-charcoal/10 pt-36 pb-24 sm:pt-44 sm:pb-32">
          <div className="container-x">
            <header>
              <div lang="en">
                <Reveal>
                  <Eyebrow>
                    <Link href="/blog" className="transition-colors duration-300 hover:text-forest">
                      ESC Blog
                    </Link>
                  </Eyebrow>
                </Reveal>
              </div>
              <h1
                id="page-title"
                lang={textLanguage(title)}
                className="mt-6 max-w-5xl font-serif text-[length:min(2.25rem,11.25vw)] leading-[1.1] font-light tracking-[-0.025em] text-balance break-words sm:text-5xl lg:text-6xl"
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
                {summary && (
                  <p lang={textLanguage(summary)} className="mt-7 max-w-3xl text-lg leading-relaxed break-words text-charcoal/75 sm:text-xl sm:leading-relaxed">
                    {summary}
                  </p>
                )}
                <div className="mt-8 max-w-3xl border-t border-charcoal/15 pt-5">
                  {authors.length > 0 && (
                    <p lang="en" className="mb-1.5 font-medium break-words">
                      <span className="sr-only">By </span>
                      <Byline names={authors} />
                    </p>
                  )}
                  <ArticleMeta article={article} />
                </div>
              </Reveal>
            </header>

            {/* Whole and in its own shape: it may be a chart. */}
            {photo && (
              <figure className="mt-12">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  preload
                  sizes="(min-width: 1440px) 83rem, 94vw"
                  unoptimized={photo.unoptimized}
                  style={{ width: widthWithin(photo, "78vh") }}
                  className="h-auto rounded-2xl bg-sage"
                />
                <ImageCaption caption={photo.caption} credit={photo.credit} className="max-w-3xl text-charcoal/65" />
              </figure>
            )}

            <div className="mt-12 grid gap-x-12 gap-y-10 lg:mt-16 lg:grid-cols-[11rem_minmax(0,44rem)] xl:gap-x-20">
              <aside lang="en" aria-label="Article tools" className="order-last lg:order-none">
                <div className="flex flex-col gap-5 border-t border-charcoal/15 pt-5 lg:sticky lg:top-32">
                  <BackToList page="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-forest hover:underline hover:underline-offset-4">
                    Back to the Blog
                  </BackToList>
                  <ShareArticle title={title} />
                </div>
              </aside>
              <div className="min-w-0">
                <ReaderBody article={article} />
                <Notes body={article.body} />
                <References references={article.references} />
                <DocumentList documents={documents} />
                <Authors writers={article.writers} />
              </div>
            </div>
          </div>
        </article>
      </ReadingProgress>

      {more.length > 0 && (
        <section aria-labelledby="more-title" className="bg-sage/60 py-20 sm:py-24">
          <div className="container-x">
            <h2 id="more-title" className="font-serif text-3xl tracking-tight sm:text-4xl">
              More from the Blog
            </h2>
            <ul className="mt-10 grid gap-x-12 border-t border-charcoal/15 lg:grid-cols-3">
              {more.map((other) => (
                <li key={other.slug} className="group relative border-b border-charcoal/15 py-7">
                  <ArticleMeta article={other} />
                  <h3 lang={textLanguage(other.title)} className="mt-3 font-serif text-2xl leading-snug tracking-tight break-words">
                    <Link href={`/blog/${other.slug}`} className="transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest">
                      <Titled text={other.title} />
                    </Link>
                  </h3>
                  <p className="mt-3 text-sm break-words text-charcoal/75">
                    <Byline names={other.authors} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
