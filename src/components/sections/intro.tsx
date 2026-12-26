import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { CurveMotif, ScrollHighlight } from "@/components/motion/kinetic-text";
import { ParallaxY } from "@/components/motion/parallax-y";
import { Eyebrow } from "@/components/ui/section-heading";
import { TextLink } from "@/components/ui/button";
import { site, type HomepageContent } from "@/content/site";
import { SectionEdge } from "@/components/motion/section-edge";

export function Intro({ statement, heading, paragraph, facts }: HomepageContent["about"]) {
  return (
    <section
      id="intro"
      data-thread="light"
      aria-labelledby="about-title"
      className="bg-atmosphere-light relative overflow-x-clip pt-24 pb-24 sm:pt-32 sm:pb-32 lg:pt-40 lg:pb-44"
    >
      <SectionEdge fill="#fbfaf6" className="max-lg:hidden" />
      <span id="about" className="absolute top-0" aria-hidden="true" />
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-3">
            <Reveal>
              <Eyebrow index="01" ripple>About the Center</Eyebrow>
            </Reveal>
            <CurveMotif className="mt-10 hidden w-36 lg:block" />
          </div>
          <div className="lg:col-span-9">
            <h2 id="about-title" className="sr-only">
              {heading}
            </h2>
            {/* The factual founding statement, lit word by word on scroll. */}
            <ScrollHighlight
              text={statement}
              className="font-serif text-[clamp(1.9rem,4.2vw,4rem)] leading-[1.12] font-light tracking-[-0.02em] text-forest-deep"
            />
          </div>
        </div>

        <div className="mt-20 grid gap-16 lg:mt-32 lg:grid-cols-12 lg:gap-8">
          <div className="relative lg:col-span-5">
            <ParallaxY distance={60}>
              <p
                aria-hidden="true"
                className="text-outline font-serif text-[clamp(7rem,20vw,16rem)] leading-[0.8] font-light tracking-[-0.06em] text-forest"
              >
                {site.established}
              </p>
            </ParallaxY>
            <Reveal className="mt-6 flex items-center gap-3 text-sm text-charcoal/60">
              <span className="h-px w-10 bg-crimson" aria-hidden="true" />
              Established {site.established}
            </Reveal>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal>
              <p className="font-serif text-3xl leading-[1.15] tracking-tight text-balance sm:text-4xl">
                {heading}
              </p>
            </Reveal>
            {paragraph && (
              <Reveal delay={0.1}>
                <p className="mt-6 text-lg leading-relaxed text-charcoal/70">{paragraph}</p>
              </Reveal>
            )}

            {facts.length > 0 && (
              <Stagger as="div" className="mt-12 border-t border-charcoal/15" stagger={0.1}>
                <dl>
                  {facts.map((fact, i) => (
                    <StaggerItem
                      key={i}
                      className="group grid grid-cols-1 gap-1 border-b border-charcoal/15 py-5 transition-colors duration-500 hover:bg-white/50 sm:grid-cols-3 sm:gap-6 sm:px-3"
                    >
                      <dt className="text-xs font-medium uppercase tracking-[0.2em] text-charcoal/50">
                        {fact.label}
                      </dt>
                      <dd className="font-serif text-xl transition-transform duration-500 ease-editorial group-hover:translate-x-1 sm:col-span-2">
                        {fact.value}
                      </dd>
                    </StaggerItem>
                  ))}
                </dl>
              </Stagger>
            )}

            <Reveal delay={0.2} className="mt-10">
              <TextLink href="/about" className="text-forest">
                Read the full story
              </TextLink>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
