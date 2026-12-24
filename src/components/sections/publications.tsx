import Image from "next/image";
import Link from "next/link";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { TextLink } from "@/components/ui/button";
import { SectionEdge } from "@/components/motion/section-edge";
import { ScrollRise } from "@/components/motion/scroll-rise";
import { Carousel } from "@/components/ui/carousel";
import { Signal } from "@/components/ui/signal";
import { SectionHeading } from "@/components/ui/section-heading";
import { TiltCard } from "@/components/ui/tilt-card";
import { brand, publications, type Publication } from "@/content/site";

const tones = {
  forest: "bg-[linear-gradient(155deg,#2a7a4f_0%,var(--color-forest)_35%,var(--color-night)_100%)]",
  charcoal: "bg-[linear-gradient(155deg,#3a423d_0%,var(--color-charcoal)_45%,#0b0d0c_100%)]",
};

/** A typographic journal cover, drawn in CSS — placeholder for real artwork. */
function Cover({ pub, issue }: { pub: Publication; issue: number }) {
  return (
    <div
      className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-r-xl rounded-l-sm p-6 text-ivory shadow-[0_40px_70px_-30px_rgb(10_31_21/0.7)] sm:p-7 ${tones[pub.coverTone]}`}
    >
      {/* spine */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3 bg-black/25" />
      <span aria-hidden="true" className="absolute inset-y-0 left-3 w-px bg-white/10" />
      {/* data pattern */}
      <svg aria-hidden="true" viewBox="0 0 300 400" className="absolute inset-0 h-full w-full opacity-[0.14]">
        {Array.from({ length: 14 }, (_, k) => (
          <line key={k} x1="0" y1={30 + k * 28} x2="300" y2={30 + k * 28} stroke="white" strokeWidth="0.5" />
        ))}
        <path
          d={`M-10 ${330 - issue * 14} C 80 ${300 - issue * 10}, 160 ${210 + issue * 8}, 310 ${110 + issue * 12}`}
          stroke="#d94b50"
          strokeWidth="3"
          fill="none"
        />
      </svg>

      <div className="relative flex items-start justify-between">
        <Image src={brand.mark.src} alt="" width={36} height={40} className="h-9 w-auto opacity-90" />
        <span className="text-[0.6rem] font-medium uppercase tracking-[0.25em] text-ivory/60">
          Issue {String(issue).padStart(2, "0")}
        </span>
      </div>
      <div className="relative">
        <span aria-hidden="true" className="mb-4 block h-0.5 w-10 bg-crimson" />
        <p className="font-serif text-[2.6rem] leading-none tracking-tight">{pub.abbreviation}</p>
        <p className="mt-3 font-serif text-sm leading-snug italic text-ivory/75">{pub.title}</p>
        <p className="mt-6 text-[0.6rem] uppercase tracking-[0.25em] text-ivory/45">Vol. — · Year —</p>
      </div>
    </div>
  );
}

function JournalDetails({ pub, index }: { pub: Publication; index: number }) {
  return (
    <article>
      <Reveal>
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-crimson">
          Journal {String(index + 1).padStart(2, "0")}
        </p>
        <h3 className="mt-3 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
          {pub.title} <span className="text-charcoal/35">({pub.abbreviation})</span>
        </h3>
        <p className="mt-4 max-w-md leading-relaxed text-charcoal/70">{pub.description}</p>
      </Reveal>
      <Stagger as="ol" className="mt-8 border-t border-charcoal/15" stagger={0.08}>
        {pub.entries.map((e, i) => (
          <StaggerItem
            as="li"
            key={i}
            className="group grid grid-cols-[2rem_1fr] gap-3 border-b border-charcoal/15 py-4 text-sm transition-colors duration-500 hover:bg-white/40 sm:grid-cols-[2rem_1fr_auto]"
          >
            <span className="tabular-nums text-charcoal/40">{String(i + 1).padStart(2, "0")}</span>
            <span className="transition-transform duration-500 ease-editorial group-hover:translate-x-1">
              <span className="font-serif text-lg">{e.title}</span>
              <span className="block text-charcoal/55">{e.author}</span>
            </span>
            <span className="col-start-2 text-xs text-charcoal/50 sm:col-start-3 sm:pt-1.5">{e.issue}</span>
          </StaggerItem>
        ))}
      </Stagger>
      <Reveal delay={0.15} className="mt-8">
        <TextLink href={pub.href} className="text-forest">
          Browse the {pub.abbreviation} archive
        </TextLink>
      </Reveal>
    </article>
  );
}

export function Publications() {
  // Interleave placeholder issues of both journals for the shelf.
  const max = Math.max(...publications.map((p) => p.issueCount));
  const shelf = Array.from({ length: max }, (_, k) =>
    publications.filter((p) => k < p.issueCount).map((p) => ({ pub: p, issue: max - k })),
  ).flat();

  return (
    <section
      id="publications"
      data-thread="light"
      aria-labelledby="publications-title"
      className="bg-atmosphere-sage relative overflow-x-clip py-24 sm:py-32 lg:py-40"
    >
      <SectionEdge fill="#e8eae5" />
      <div className="container-x grid gap-8 lg:grid-cols-12">
        <SectionHeading
          id="publications-title"
          index="04"
          eyebrow="Publications"
          title="Scholarship, in"
          accent="print."
          className="lg:col-span-7"
        />
        <Reveal delay={0.2} className="self-end lg:col-span-4 lg:col-start-9">
          <p className="leading-relaxed text-charcoal/70">
            Placeholder: an introduction to the Center’s student publications and editorial process will
            appear here. Covers shown are design placeholders.
          </p>
        </Reveal>
      </div>

      <ScrollRise className="mt-14 lg:mt-20" tilt={24}>
        <Carousel label="Publication issues" slideClassName="w-[64vw] sm:w-[16rem] lg:w-[17.5rem]" gap="gap-6 sm:gap-10">
          {shelf.map(({ pub, issue }) => (
            <Link key={`${pub.slug}-${issue}`} href={pub.href} className="signal-host group block" draggable={false}>
              <TiltCard className="rounded-xl">
                <Cover pub={pub} issue={issue} />
              </TiltCard>
              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-charcoal/50">
                  {pub.abbreviation} · Issue placeholder
                </p>
                <Signal className="h-4 w-12 shrink-0 text-forest/60" />
              </div>
              <p className="mt-1 font-serif text-lg transition-colors group-hover:text-forest">{pub.title}</p>
            </Link>
          ))}
        </Carousel>
      </ScrollRise>

      <div className="container-x mt-24 grid gap-16 lg:mt-32 xl:grid-cols-2 xl:gap-20">
        {publications.map((pub, i) => (
          <JournalDetails key={pub.slug} pub={pub} index={i} />
        ))}
      </div>
    </section>
  );
}
