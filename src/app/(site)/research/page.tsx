import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Prose, textLanguage } from "@/components/about/prose";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { CurveMotif, RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { ReadingActions } from "@/components/publications/reading";
import { AboutPage, Elsewhere, Introduction, SectionList } from "@/components/resources/page-parts";
import { DraftMark, hasMakers, Makers, ResourceCover, Text, typeOf } from "@/components/resources/parts";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import { contentLanguages } from "@/content/publications";
import { resourceSections } from "@/content/resources";
import { pageIntros, researchPortal } from "@/content/site";
import { getResearch, getResourceIntro, getResources, type SiteResource } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const placeholder = pageIntros.research;
const { label: title, path } = resourceSections.research;

export async function generateMetadata(): Promise<Metadata> {
  const intro = await getResourceIntro("research");
  return { title, description: intro?.introduction || placeholder.description, ...(await pageTags(path)) };
}

/** The leading item as an opened report: the cover on the left page, what it is on the right one. */
async function OpenedReport({ item: r, label }: { item: SiteResource; label: string }) {
  const summit = (await getResearch(r.slug))?.summit;
  const facts = [
    { label: "Published", value: r.date },
    { label: "In", value: r.publishedIn },
    { label: "Language", value: r.language && contentLanguages[r.language] },
  ].filter((fact) => fact.value);
  return (
    <Reveal>
      <article aria-labelledby="lead-title" className="relative grid bg-[#fdfcf8] shadow-[0_50px_90px_-50px_rgb(10_31_21/0.55)] ring-1 ring-charcoal/10 lg:grid-cols-2">
        {/* the fold */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-24 -translate-x-1/2 bg-[linear-gradient(to_right,transparent,rgb(25_30_27/0.09)_48%,rgb(25_30_27/0.16)_50%,rgb(25_30_27/0.06)_52%,transparent)] lg:block" />
        <div className="grid place-items-center bg-sage/60 px-8 py-10 sm:py-14 lg:px-16 lg:py-20">
          <div className={`w-full ${r.cover && r.cover.width > r.cover.height ? "max-w-md" : "max-w-52 sm:max-w-64 lg:max-w-80"}`}>
            <ResourceCover resource={r} preload sizes="(min-width: 1024px) 28rem, 16rem" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col px-6 py-10 sm:px-12 lg:py-16 lg:pr-14 lg:pl-20">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-forest">
            {[label, typeOf(r)].filter(Boolean).join(" · ")}
            {r.draft && <DraftMark />}
          </p>
          <h2 id="lead-title" lang={textLanguage(r.title)} className={`mt-5 font-serif leading-[1.14] tracking-tight text-balance break-words ${r.title.length > 90 ? "text-2xl sm:text-3xl" : "text-3xl sm:text-[2.6rem]"}`}>
            <Link href={r.href} className="transition-colors duration-300 hover:text-forest">
              <Text serif>{r.title}</Text>
            </Link>
          </h2>
          {hasMakers(r) && (
            <p className="mt-5 font-medium break-words">
              <Makers resource={r} />
            </p>
          )}
          {r.summary && <Prose text={r.summary} className="mt-5 leading-relaxed text-charcoal/80" />}
          {(facts.length > 0 || summit) && (
            <dl className="mt-8 grid gap-x-10 gap-y-4 border-t border-charcoal/15 pt-6 sm:grid-cols-2">
              {facts.map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-charcoal/70">{label}</dt>
                  <dd className="mt-0.5 font-serif text-lg leading-snug break-words">
                    <Text serif>{value!}</Text>
                  </dd>
                </div>
              ))}
              {summit && (
                <div className="min-w-0">
                  <dt className="text-sm text-charcoal/70">Related Summit</dt>
                  <dd className="mt-0.5 font-serif text-lg leading-snug break-words">
                    <Link href={summit.href} className="underline decoration-charcoal/30 underline-offset-4 hover:text-forest">
                      {summit.title}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
          )}
          <div className="mt-10 lg:mt-auto lg:pt-10">
            <ReadingActions issue={r} on="light" />
            <Link href={r.href} className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-forest underline underline-offset-4">
              Abstract and details
              <span className="sr-only"> of {r.title}</span>
            </Link>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export default async function ResearchLandingPage() {
  const [{ list, preview }, intro] = await Promise.all([getResources("research"), getResourceIntro("research")]);
  const introduction = intro?.introduction || placeholder.description;
  // Until something is published, the page stays as it is. With its introduction it can open with the portal alone.
  if (!list.length && !intro) return <PagePlaceholder {...placeholder} />;

  const chosen = list.find((r) => r.featured);
  const lead = chosen ?? list[0];
  return (
    <>
      <section aria-labelledby="page-title" className="bg-atmosphere-light relative overflow-hidden pt-40 pb-20 sm:pt-48 sm:pb-28">
        <div className="container-x relative">
          <Reveal>
            <Eyebrow>{placeholder.eyebrow}</Eyebrow>
          </Reveal>
          <h1 id="page-title" className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl">
            <RevealWords text={title} delay={0.1} />
          </h1>
          <CurveMotif className="pointer-events-none absolute top-0 right-[4vw] hidden w-44 opacity-80 lg:block" />
          <Introduction className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal/75">{introduction}</Introduction>
          {lead && (
            <div className="mt-16 sm:mt-20">
              <OpenedReport item={lead} label={chosen ? "Featured" : "Latest"} />
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="portal-title" className="bg-atmosphere-dark grain overflow-hidden py-16 text-ivory sm:py-24 [&_:focus-visible]:outline-mint">
        <div className="container-x relative z-10 grid items-end gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_auto]">
          <Reveal className="min-w-0">
            <h2 id="portal-title" className="font-serif text-[length:min(2.25rem,11.25vw)] leading-[1.08] font-light tracking-tight text-balance sm:text-6xl">
              {researchPortal.label}
            </h2>
            <Prose text={intro?.portal || "Data sources, tools and tutorials for people who are new to research. The portal is another website of the Center."} className="mt-6 max-w-2xl leading-relaxed text-ivory/80" />
          </Reveal>
          <a
            href={researchPortal.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 justify-self-start rounded-full border border-ivory bg-ivory px-6 py-3.5 text-sm font-medium tracking-wide text-forest-deep transition-colors duration-300 hover:border-mint hover:bg-mint"
          >
            Open the portal
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            <span className="sr-only"> (another website, opens in a new tab)</span>
          </a>
        </div>
      </section>

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x [&>*:first-child]:mt-0 [&>.hidden+*]:mt-0">
          {lead ? <SectionList displayed={[lead]} list={list} preview={preview} section="research" /> : null}
          <AboutPage intro={intro} />
          {lead ? (
            <Elsewhere lead="Also from the Center" to={["publications", "library", "study"]} />
          ) : (
            <div className="mt-14">
              <ButtonLink href="/" variant="outline">
                Back to the homepage
              </ButtonLink>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
