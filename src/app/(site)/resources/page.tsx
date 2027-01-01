import type { Metadata } from "next";
import { textLanguage } from "@/components/about/prose";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { CurveMotif, RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { AboutPage, Elsewhere, Introduction, NoEntriesYet, SectionList } from "@/components/resources/page-parts";
import { detailsOf, DraftMark, entryId, EntryFiles, EntryLink, hasMakers, Makers, Text, typeOf } from "@/components/resources/parts";
import { Eyebrow } from "@/components/ui/section-heading";
import { purposeKeys, purposeOf, resourceSections, studyPurposes } from "@/content/resources";
import { pageIntros } from "@/content/site";
import { getResourceIntro, getResources, type SiteResource } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const placeholder = pageIntros.resources;
const { label: title, path } = resourceSections.study;

export async function generateMetadata(): Promise<Metadata> {
  const intro = await getResourceIntro("study");
  // Searches and filters are in the address, but they are all this one page.
  return { title, description: intro?.introduction || placeholder.description, ...(await pageTags(path)) };
}

/** What the committee wants a student to open first. Ruled columns, as notes laid side by side. */
function StartHere({ featured }: { featured: SiteResource[] }) {
  const wide = featured.length === 1;
  return (
    <section aria-labelledby="start-title" className="bg-atmosphere-sage border-y border-charcoal/10 py-14 sm:py-20">
      <div className="container-x">
        <h2 id="start-title" className="font-serif text-4xl tracking-tight sm:text-5xl">
          Start here
        </h2>
        <ul className={`mt-10 grid gap-y-10 ${wide ? "" : featured.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"} lg:gap-x-12`}>
          {featured.map((r) => (
            <Reveal as="li" y={16} key={r.slug} className="min-w-0">
              <article id={entryId(r.slug)} className="group relative flex h-full flex-col border-t-2 border-forest pt-6 focus:outline-none">
                <p className="flex flex-wrap items-center gap-3 text-sm font-medium text-forest">
                  {typeOf(r)}
                  {r.draft && <DraftMark />}
                </p>
                <h3 lang={textLanguage(r.title)} className={`mt-3 font-serif leading-[1.18] tracking-tight text-balance break-words ${wide ? "max-w-4xl text-3xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>
                  <EntryLink resource={r} className="transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest">
                    <Text serif>{r.title}</Text>
                  </EntryLink>
                </h3>
                {r.summary && (
                  <p className="mt-4 max-w-2xl leading-relaxed break-words text-charcoal/80">
                    <Text>{r.summary}</Text>
                  </p>
                )}
                {hasMakers(r) && (
                  <p className="mt-4 text-sm font-medium break-words">
                    <Makers resource={r} />
                  </p>
                )}
                <p className="mt-1 mb-6 text-sm break-words text-charcoal/75">{[r.date, detailsOf(r)].filter(Boolean).join(" · ")}</p>
                <EntryFiles resource={r} className="mt-auto text-charcoal/80" />
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default async function ResourcesPage() {
  const [{ list, preview }, intro] = await Promise.all([getResources("study"), getResourceIntro("study")]);
  const introduction = intro?.introduction || placeholder.description;
  // Until something is published, the page stays as it is. An editor can look ahead.
  if (!list.length && !preview) return <PagePlaceholder {...placeholder} description={introduction} />;

  const featured = list.filter((r) => r.featured).slice(0, 3);
  const others = list.filter((r) => !featured.includes(r));
  const drawers = purposeKeys.flatMap((key) => {
    const count = others.filter(({ type }) => purposeOf(type) === key).length;
    return count ? [{ key, count, label: studyPurposes[key].label }] : [];
  });
  return (
    <>
      <section aria-labelledby="page-title" className="bg-atmosphere-light relative overflow-hidden pt-40 pb-16 sm:pt-48 sm:pb-20">
        {/* ruled paper */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_39px,rgb(23_91_58/0.09)_40px)] bg-[size:100%_40px] [mask-image:linear-gradient(to_right,transparent,black_70%)]" />
        <div className="container-x relative grid items-end gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <Reveal>
              <Eyebrow>Resources</Eyebrow>
            </Reveal>
            <h1 id="page-title" className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl">
              <RevealWords text={title} delay={0.1} />
            </h1>
            <Introduction className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal/75">{introduction}</Introduction>
          </div>
          {drawers.length > 1 ? (
            <Reveal delay={0.2}>
              {/* An index card, lying on the desk. */}
              <nav aria-label="On this page" className="rounded-[3px] border-t-4 border-crimson bg-[#fdfcf8] px-6 pt-5 pb-3 shadow-[0_24px_50px_-28px_rgb(10_31_21/0.45)] ring-1 ring-charcoal/10 lg:rotate-[0.6deg]">
                <ul className="divide-y divide-charcoal/15">
                  {drawers.map(({ count, key, label }) => (
                    <li key={key}>
                      <a href={`#for-${key}`} className="flex items-baseline justify-between gap-4 py-3 font-serif text-lg tracking-tight transition-colors duration-300 hover:text-forest">
                        {label}
                        <span className="font-sans text-sm text-charcoal/65 tabular-nums">
                          {count}
                          <span className="sr-only"> {count === 1 ? "resource" : "resources"}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </Reveal>
          ) : (
            <CurveMotif className="pointer-events-none hidden w-40 justify-self-end opacity-80 lg:block" />
          )}
        </div>
      </section>

      {featured.length > 0 && <StartHere featured={featured} />}

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x [&>*:first-child]:mt-0 [&>.hidden+*]:mt-0">
          {list.length ? <SectionList displayed={featured} list={list} preview={preview} section="study" /> : <NoEntriesYet />}
          <AboutPage intro={intro} />
          <Elsewhere lead="Also from the Center" to={["research", "library", "publications"]} />
        </div>
      </div>
    </>
  );
}
