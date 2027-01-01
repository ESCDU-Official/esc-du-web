import type { Metadata } from "next";
import { Mixed, textLanguage } from "@/components/about/prose";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { AboutPage, Elsewhere, Introduction, NoEntriesYet, SectionList } from "@/components/resources/page-parts";
import { detailsOf, DraftMark, entryId, EntryFiles, EntryLink, hasMakers, Makers, ResourceCover, Text, typeOf } from "@/components/resources/parts";
import { Eyebrow } from "@/components/ui/section-heading";
import { resourceSections } from "@/content/resources";
import { pageIntros } from "@/content/site";
import { getResourceIntro, getResources, type SiteResource } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const placeholder = pageIntros.digitalLibrary;
const { label: title, path } = resourceSections.library;

export async function generateMetadata(): Promise<Metadata> {
  const intro = await getResourceIntro("library");
  // Searches and filters are in the address, but they are all this one page.
  return { title, description: intro?.introduction || placeholder.description, ...(await pageTags(path)) };
}

/** Documents that stand with their covers in front, on a shelf of the reading room. */
function OnDisplay({ featured }: { featured: SiteResource[] }) {
  return (
    <section aria-labelledby="display-title" className="mt-16 sm:mt-24">
      <h2 id="display-title" className="font-serif text-3xl tracking-tight sm:text-4xl">
        On display
      </h2>
      <Stagger as="ul" className={`mt-10 grid gap-x-12 gap-y-14 ${featured.length === 1 ? "" : featured.length === 2 ? "lg:grid-cols-2" : "md:grid-cols-3"}`}>
        {featured.map((r) => (
          <StaggerItem as="li" key={r.slug} className="min-w-0">
            <article id={entryId(r.slug)} className={`group relative h-full focus:outline-none ${featured.length < 3 ? "grid gap-x-8 gap-y-7 sm:grid-cols-[13rem_minmax(0,1fr)]" : "flex flex-col"}`}>
              <div className={`flex items-end border-b-2 border-ivory/30 ${featured.length < 3 ? "self-start" : "md:h-72"}`}>
                <div className={`transition-transform duration-700 ease-editorial group-hover:-translate-y-1.5 ${r.cover && r.cover.width > r.cover.height ? "w-52" : "w-40 md:w-44"}`}>
                  <ResourceCover resource={r} sizes="13rem" />
                </div>
              </div>
              <div className={`min-w-0 ${featured.length < 3 ? "" : "mt-6"}`}>
                <p className="flex flex-wrap items-center gap-3 text-sm text-mint">
                  {[typeOf(r), r.date].filter(Boolean).join(", ")}
                  {r.draft && (
                    <span className="rounded-full bg-ivory">
                      <DraftMark />
                    </span>
                  )}
                </p>
                <h3 lang={textLanguage(r.title)} className="mt-2 max-w-3xl font-serif text-2xl leading-snug tracking-tight text-balance break-words sm:text-[1.75rem]">
                  <EntryLink resource={r} className="decoration-ivory/40 underline-offset-[6px] after:absolute after:inset-0 group-hover:underline">
                    <Text serif>{r.title}</Text>
                  </EntryLink>
                </h3>
                {hasMakers(r) && (
                  <p className="mt-3 text-sm font-medium break-words text-ivory/90">
                    <Makers resource={r} />
                  </p>
                )}
                {r.summary && (
                  <p className="mt-3 max-w-2xl leading-relaxed break-words text-ivory/80">
                    <Text>{r.summary}</Text>
                  </p>
                )}
                {detailsOf(r) && <p className="mt-3 text-sm break-words text-ivory/75">{detailsOf(r)}</p>}
                <EntryFiles resource={r} className="mt-4 text-ivory/90" />
              </div>
            </article>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export default async function DigitalLibraryPage() {
  const [{ list, preview }, intro] = await Promise.all([getResources("library"), getResourceIntro("library")]);
  const introduction = intro?.introduction || placeholder.description;
  // Until something is published, the page stays as it is. An editor can look ahead.
  if (!list.length && !preview) return <PagePlaceholder {...placeholder} description={introduction} />;

  const featured = list.filter((r) => r.featured).slice(0, 3);
  const quotation = intro?.quotation;
  return (
    <>
      <section aria-labelledby="page-title" className="bg-atmosphere-dark grain overflow-hidden pt-40 pb-20 text-ivory sm:pt-48 sm:pb-28 [&_:focus-visible]:outline-mint">
        <div className="container-x relative z-10">
          <div className="grid items-end gap-x-16 gap-y-14 lg:grid-cols-12">
            <div className={quotation ? "lg:col-span-7" : "lg:col-span-12"}>
              <Reveal>
                <Eyebrow tone="light">{placeholder.eyebrow}</Eyebrow>
              </Reveal>
              <h1 id="page-title" className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl">
                <RevealWords text={title} delay={0.1} />
              </h1>
              <Introduction className="mt-8 max-w-xl text-lg leading-relaxed text-ivory/80">{introduction}</Introduction>
            </div>
            {quotation && (
              <Reveal as="figure" delay={0.25} className="min-w-0 border-l-2 border-crimson pl-7 lg:col-span-5">
                <blockquote lang={textLanguage(quotation.text)} className="font-serif text-2xl leading-snug break-words italic sm:text-[1.75rem] [&:lang(bn)]:not-italic [&_:lang(bn)]:not-italic">
                  <Mixed text={quotation.text} serif />
                </blockquote>
                {quotation.by && (
                  <figcaption lang={textLanguage(quotation.by)} className="mt-4 text-sm break-words text-ivory/75">
                    {quotation.by}
                  </figcaption>
                )}
              </Reveal>
            )}
          </div>
          {featured.length > 0 && <OnDisplay featured={featured} />}
        </div>
      </section>

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x [&>*:first-child]:mt-0 [&>.hidden+*]:mt-0">
          {list.length ? <SectionList displayed={featured} list={list} preview={preview} section="library" /> : <NoEntriesYet />}
          <AboutPage intro={intro} />
          <Elsewhere lead="On other shelves" to={["publications", "digest", "research"]} />
        </div>
      </div>
    </>
  );
}
