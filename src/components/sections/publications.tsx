import Link from "next/link";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { TextLink } from "@/components/ui/button";
import { SectionEdge } from "@/components/motion/section-edge";
import { ScrollRise } from "@/components/motion/scroll-rise";
import { Carousel } from "@/components/ui/carousel";
import { Signal } from "@/components/ui/signal";
import { SectionHeading } from "@/components/ui/section-heading";
import { TiltCard } from "@/components/ui/tilt-card";
import { Cover } from "@/components/publications/cover";
import { publicationSeries } from "@/content/publications";
import type { HomepageContent, Journal } from "@/content/site";
import { languageOf } from "@/lib/committee";

function JournalDetails({ journal: { description, href, rows, rowsLabel, series } }: { journal: Journal }) {
  const { kind, name, short } = publicationSeries[series];
  return (
    <article>
      <Reveal>
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-crimson-ink">{kind}</p>
        <h3 className="mt-3 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
          {name} {short !== name && <span className="text-charcoal/35">({short})</span>}
        </h3>
        {description && (
          <p lang={languageOf(description)} className="mt-4 max-w-md leading-relaxed text-charcoal/70">
            {description}
          </p>
        )}
        {rowsLabel && <h4 className="mt-8 text-sm font-medium text-charcoal/70">{rowsLabel}</h4>}
      </Reveal>
      {rows.length > 0 && (
        <Stagger as="ol" className={`${rowsLabel ? "mt-3" : "mt-8"} border-t border-charcoal/15`} stagger={0.08}>
          {rows.map((row, i) => (
            <StaggerItem
              as="li"
              key={i}
              className="group relative grid grid-cols-[2rem_1fr] gap-3 border-b border-charcoal/15 py-4 text-sm transition-colors duration-500 hover:bg-white/40 sm:grid-cols-[2rem_1fr_auto]"
            >
              <span className="tabular-nums text-charcoal/70">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 break-words transition-transform duration-500 ease-editorial group-hover:translate-x-1">
                <span lang={languageOf(row.title)} className="font-serif text-lg">
                  {row.href ? (
                    <Link href={row.href} className="after:absolute after:inset-0">
                      {row.title}
                    </Link>
                  ) : (
                    row.title
                  )}
                </span>
                {row.detail && (
                  <span lang={languageOf(row.detail)} className="block text-charcoal/70">
                    {row.detail}
                  </span>
                )}
              </span>
              {row.note && <span className="col-start-2 text-xs text-charcoal/70 sm:col-start-3 sm:pt-1.5">{row.note}</span>}
            </StaggerItem>
          ))}
        </Stagger>
      )}
      <Reveal delay={0.15} className="mt-8">
        <TextLink href={href} className="text-forest">
          Browse the {short} archive
        </TextLink>
      </Reveal>
    </article>
  );
}

export function Publications({ description, journals, shelf }: HomepageContent["publications"]) {
  return (
    <section
      id="publications"
      data-thread="light"
      aria-labelledby="publications-title"
      className="bg-atmosphere-sage relative overflow-x-clip py-24 sm:py-32 lg:py-40"
    >
      <SectionEdge fill="#e8eae5" />
      <div className="container-x grid grid-cols-1 gap-8 lg:grid-cols-12">
        <SectionHeading
          id="publications-title"
          index="04"
          eyebrow="Publications"
          title="Scholarship, in"
          accent="print."
          className="lg:col-span-7"
        />
        {description && (
          <Reveal delay={0.2} className="self-end lg:col-span-4 lg:col-start-9">
            <p lang={languageOf(description)} className="leading-relaxed text-charcoal/70">{description}</p>
          </Reveal>
        )}
      </div>

      {shelf.length > 0 && (
        <ScrollRise className="mt-14 lg:mt-20" tilt={24}>
          <Carousel label="Publication issues" slideClassName="w-[64vw] sm:w-[16rem] lg:w-[17.5rem]" gap="gap-6 sm:gap-10">
            {shelf.map(({ cover, href, key, label, title }) => (
              <Link key={key} href={href} className="signal-host group block" draggable={false}>
                <TiltCard className="rounded-xl">
                  <Cover cover={cover} sizes="(min-width: 1024px) 17.5rem, (min-width: 640px) 16rem, 64vw" />
                </TiltCard>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-charcoal/70">{label}</p>
                  <Signal className="h-4 w-12 shrink-0 text-forest/60" />
                </div>
                <p lang={languageOf(title)} className="mt-1 line-clamp-3 font-serif text-lg break-words transition-colors group-hover:text-forest">
                  {title}
                </p>
              </Link>
            ))}
          </Carousel>
        </ScrollRise>
      )}

      <div className="container-x mt-24 grid gap-16 lg:mt-32 xl:grid-cols-2 xl:gap-20">
        {journals.map((journal) => (
          <JournalDetails key={journal.series} journal={journal} />
        ))}
      </div>
    </section>
  );
}
