import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Prose, textLanguage } from "@/components/about/prose";
import { BackToList, ShareArticle } from "@/components/blog/reading-tools";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { ReadingActions } from "@/components/publications/reading";
import { DraftMark, ResourceCover, Text, typeOf } from "@/components/resources/parts";
import { contentLanguages } from "@/content/publications";
import { isResourceSlug, resourceSubjects, type ResourceType } from "@/content/resources";
import { site } from "@/content/site";
import { findResource, getResearch, type ResearchPage } from "@/lib/cms/queries";
import { shareImages } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

type Props = PageProps<"/research/[slug]">;

// Built on the first visit, then kept until something is published.
export const generateStaticParams = () => [];

async function find({ params }: Props) {
  const { slug } = await params;
  // Anything else cannot be an address, so the database is not asked.
  if (!isResourceSlug(slug)) return null;
  const item = await getResearch(slug);
  if (item) return item;
  // It has moved to another section. Not a permanent redirect, because it can move back.
  const moved = await findResource(slug);
  if (moved) redirect(moved);
  return null;
}

const describe = ({ abstract, summary }: ResearchPage) => summary || abstract?.slice(0, 300);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const item = await find(props);
  if (!item) return { title: "Page not found", robots: { index: false } };
  const { authors, cover, date, href, institution, language, title, year } = item;
  const description = describe(item);
  const share = shareImages(cover);
  return {
    title,
    description,
    authors: authors.map(({ name }) => ({ name })),
    alternates: { canonical: href },
    openGraph: { ...share.openGraph, type: "article", title, description, locale: language === "bn" ? "bn_BD" : "en_US" },
    twitter: share.twitter,
    // Read by academic search engines.
    other: {
      citation_title: title,
      ...(authors.length && { citation_author: authors.map(({ name }) => name) }),
      ...(date && { citation_publication_date: String(year) }),
      ...(institution && { citation_technical_report_institution: institution }),
      ...(language && language !== "mixed" && { citation_language: language }),
    },
  };
}

const schemaTypes: Partial<Record<ResourceType, string>> = { report: "Report", thesis: "Thesis" };

/** For search engines. Addresses are left out: they must be complete, and the website has no final one yet. */
function structuredData(item: ResearchPage) {
  const { abstract, authors, institution, language, licence, subjects, title, type, year } = item;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": (type && schemaTypes[type]) ?? "ScholarlyArticle",
    name: title,
    headline: title,
    description: describe(item),
    abstract,
    author: authors.length ? authors.map(({ affiliation, name }) => ({ "@type": "Person", name, affiliation: affiliation && { "@type": "Organization", name: affiliation } })) : undefined,
    datePublished: year ? String(year) : undefined,
    inLanguage: language === "mixed" ? ["en", "bn"] : language,
    license: licence,
    about: subjects.length ? subjects.map((key) => resourceSubjects[key]) : undefined,
    publisher: institution ? { "@type": "Organization", name: institution } : undefined,
    isPartOf: { "@type": "WebSite", name: site.name },
  }).replace(/</g, "\\u003c");
}

function Fact({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="border-t border-charcoal/15 py-4">
      <dt className="text-sm text-charcoal/70">{label}</dt>
      <dd className="mt-1 leading-relaxed break-words">{children}</dd>
    </div>
  );
}

export default async function ResearchItemPage(props: Props) {
  const item = await find(props);
  if (!item) notFound();
  const { abstract, authors, date, draft, institution, language, licence, publishedIn, subjects, summary, summit, title } = item;
  const size = title.length > 110 ? "text-3xl sm:text-4xl lg:text-[2.75rem]" : "text-4xl sm:text-5xl lg:text-6xl";
  const facts = Boolean(date || publishedIn || institution || language || subjects.length || licence || summit);

  return (
    <article aria-labelledby="page-title">
      {!item.preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(item) }} />}
      <header className="bg-atmosphere-dark grain overflow-hidden pt-40 pb-20 text-ivory sm:pt-48 sm:pb-24 [&_:focus-visible]:outline-mint">
        <div className="container-x relative z-10 grid items-start gap-x-16 gap-y-12 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
          <div className="min-w-0">
            <Reveal>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-mint">
                <Link href="/research" className="underline decoration-mint/40 underline-offset-4 transition-colors duration-300 hover:text-ivory">
                  Research
                </Link>
                {typeOf(item) && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span>{typeOf(item)}</span>
                  </>
                )}
                {draft && (
                  <span className="rounded-full bg-ivory">
                    <DraftMark />
                  </span>
                )}
              </p>
            </Reveal>
            <h1 id="page-title" lang={textLanguage(title)} className={`mt-6 max-w-4xl font-serif leading-[1.12] font-light tracking-[-0.02em] text-balance break-words ${size}`}>
              {/* The word-by-word reveal clips Bangla vowel signs, so a title with any Bangla simply fades in. */}
              {languageOf(title) ? (
                <Reveal delay={0.1}>
                  <Text serif>{title}</Text>
                </Reveal>
              ) : (
                <RevealWords text={title} delay={0.1} stagger={0.03} />
              )}
            </h1>
            <Reveal delay={0.16}>
              {authors.length > 0 ? (
                <ul aria-label={authors.length === 1 ? "Author" : "Authors"} className={`mt-9 border-t border-ivory/20 pt-6 ${authors.length > 3 ? "grid gap-x-10 gap-y-4 sm:grid-cols-2" : "space-y-3"}`}>
                  {authors.map(({ affiliation, name }, i) => (
                    <li key={i} className="min-w-0 break-words">
                      <span className="font-serif text-xl">
                        <Text serif>{name}</Text>
                      </span>
                      {affiliation && (
                        <span className="block text-sm text-ivory/75">
                          <Text>{affiliation}</Text>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                institution && (
                  <p className="mt-9 border-t border-ivory/20 pt-6 font-serif text-xl break-words">
                    <Text serif>{institution}</Text>
                  </p>
                )
              )}
              <div className="mt-10">
                <ReadingActions issue={item} />
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="order-first w-full max-w-44 sm:max-w-56 md:order-none md:max-w-none">
            <ResourceCover resource={item} preload sizes="(min-width: 1024px) 21rem, (min-width: 768px) 16rem, 14rem" />
          </Reveal>
        </div>
      </header>

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x">
          <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)] xl:gap-x-28">
            <div className="min-w-0">
              {summary && <Prose text={summary} className="font-serif text-2xl leading-snug text-balance" serif />}
              {abstract && (
                <section aria-labelledby="abstract-title" className={summary ? "mt-12" : ""}>
                  <h2 id="abstract-title" className="flex items-center gap-4 font-serif text-3xl tracking-tight">
                    <span aria-hidden="true" className="h-0.5 w-8 bg-crimson" />
                    Abstract
                  </h2>
                  <Prose text={abstract} className="mt-6 text-lg leading-relaxed text-charcoal/85" />
                </section>
              )}
            </div>
            {facts && (
              <section aria-labelledby="facts-title" className="min-w-0 self-start">
                <h2 id="facts-title" className="mb-5 font-serif text-2xl tracking-tight">
                  About this publication
                </h2>
                <dl className="grid border-b border-charcoal/15 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-1">
                  {date && <Fact label="Published">{date}</Fact>}
                  {publishedIn && (
                    <Fact label="Published in">
                      <Text>{publishedIn}</Text>
                    </Fact>
                  )}
                  {institution && (
                    <Fact label="Institution">
                      <Text>{institution}</Text>
                    </Fact>
                  )}
                  {language && <Fact label="Language">{contentLanguages[language]}</Fact>}
                  {subjects.length > 0 && <Fact label={subjects.length === 1 ? "Subject" : "Subjects"}>{subjects.map((key) => resourceSubjects[key]).join(", ")}</Fact>}
                  {licence && <Fact label="Licence">{licence}</Fact>}
                  {summit && (
                    <Fact label="Related Summit">
                      <Link href={summit.href} className="underline decoration-charcoal/30 underline-offset-4 hover:text-forest">
                        {summit.title}
                      </Link>
                    </Fact>
                  )}
                </dl>
              </section>
            )}
          </div>
          <aside aria-label="Research tools" className="mt-16 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-5 border-t border-charcoal/15 pt-6">
            <BackToList page="/research" className="inline-flex items-center gap-2 text-sm font-medium text-forest hover:underline hover:underline-offset-4">
              All research
            </BackToList>
            <ShareArticle inRow noun="research" title={title} />
          </aside>
        </div>
      </div>
    </article>
  );
}
