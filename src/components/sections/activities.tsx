"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { CurveGlyph } from "@/components/ui/curve-glyph";
import { Signal } from "@/components/ui/signal";
import { gsap, MEDIA, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { Activity, HomepageContent } from "@/content/site";

const num = (i: number) => String(i + 1).padStart(2, "0");

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2">
      {tags.map((t) => (
        <li key={t} className="rounded-full border border-ivory/20 px-3 py-1 text-xs tracking-wide text-ivory/70">
          {t}
        </li>
      ))}
    </ul>
  );
}

function PanelImage({ a, className, sizes }: { a: Activity; className: string; sizes: string }) {
  return (
    <div className={`signal-host group/img relative overflow-hidden ${className}`}>
      <div data-parallax-img className="absolute -inset-x-[8%] inset-y-0">
        {a.image && (
          <Image
            src={a.image.src}
            alt={a.image.alt}
            unoptimized={a.image.unoptimized}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-[1.4s] ease-editorial group-hover/img:scale-[1.06]"
          />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-night/50 via-transparent to-transparent" />
      <Signal className="absolute bottom-5 left-5 h-6 w-20 text-mint" />
    </div>
  );
}

/** Four deliberately different compositions, one per activity. */
function Panel({ a, i }: { a: Activity; i: number }) {
  const heading = (
    <>
      <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.24em] text-mint/80">
        <CurveGlyph className="h-4 w-4 text-mint/60" />
        Activity {num(i)}
      </p>
      <h3 className="mt-4 font-serif text-[clamp(min(2.2rem,11vw),3.6vw,3.8rem)] break-words leading-[1.02] tracking-[-0.02em]">
        {a.title}
      </h3>
      <p className="mt-5 max-w-md leading-relaxed text-ivory/70">{a.description}</p>
      <Tags tags={a.tags} />
    </>
  );

  const variant = i % 4;
  return (
    <article
      data-panel
      className="relative flex shrink-0 items-center py-10 lg:h-full lg:w-[min(84vw,72rem)] lg:py-0 lg:pr-[6vw]"
    >
      {/* Oversized index numeral */}
      <span
        aria-hidden="true"
        className="text-outline pointer-events-none absolute -top-2 right-0 font-serif text-[clamp(6rem,14vw,13rem)] leading-none text-ivory/10 lg:top-[8%]"
      >
        {num(i)}
      </span>

      {variant === 0 && (
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <PanelImage a={a} sizes="(min-width:1024px) 45vw, 92vw" className="aspect-[4/3] lg:col-span-7 lg:aspect-[5/4]" />
          <div className="lg:col-span-5">{heading}</div>
        </div>
      )}

      {variant === 1 && (
        <div className="w-full lg:grid lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-5 lg:pb-[10vh]">{heading}</div>
          <div className="relative mt-8 lg:col-span-7 lg:mt-0">
            <PanelImage a={a} sizes="(min-width:1024px) 42vw, 92vw" className="aspect-[3/4] lg:aspect-[4/5] lg:max-h-[68vh]" />
            {/* layered card */}
            <div className="border-gradient absolute -bottom-6 -left-4 hidden w-52 rounded-2xl p-5 text-charcoal shadow-2xl [--tw-border-fill:var(--color-ivory)] lg:block">
              <p className="font-serif text-4xl text-forest">{num(i)}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.2em] text-charcoal/70">{a.tags[0]}</p>
            </div>
          </div>
        </div>
      )}

      {variant === 2 && (
        <div className="relative w-full">
          <PanelImage a={a} sizes="(min-width:1024px) 70vw, 92vw" className="aspect-[4/3] lg:aspect-[16/8] lg:max-h-[64vh]" />
          <div className="relative -mt-16 ml-4 max-w-lg rounded-2xl bg-forest-deep/80 p-7 shadow-2xl ring-1 ring-ivory/10 backdrop-blur-md lg:absolute lg:right-10 lg:bottom-10 lg:mt-0 lg:ml-0">
            {heading}
          </div>
        </div>
      )}

      {variant === 3 && (
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5 lg:order-2">{heading}</div>
          <div className="relative lg:col-span-7 lg:order-1">
            <PanelImage a={a} sizes="(min-width:1024px) 40vw, 92vw" className="aspect-square rounded-t-full lg:max-h-[66vh]" />
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * Activities as horizontal storytelling: on desktop the section pins and
 * vertical scroll drives the panels sideways (GSAP ScrollTrigger), with each
 * image parallaxing inside its frame. Mobile gets a vertical sequence;
 * reduced-motion desktops get a natively scrollable row.
 */
export function Activities({ description, items }: HomepageContent["activities"]) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.desktopMotion, () => {
        const pin = root.current!.querySelector<HTMLElement>("[data-pin]")!;
        const track = root.current!.querySelector<HTMLElement>("[data-track]")!;
        const distance = () => track.scrollWidth - window.innerWidth;

        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.4,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });

        // Entrance: the dark stage opens from an inset window to full bleed
        // as it rises to the top of the viewport (scrubbed, reversible).
        gsap.fromTo(
          pin,
          { clipPath: "inset(9% 5% 0% 5% round 36px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            ease: "power1.out",
            scrollTrigger: { trigger: root.current, start: "top bottom", end: "top top", scrub: true },
          },
        );

        gsap.to("[data-activities-progress]", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: () => `+=${distance()}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        const parallax: ScrollTrigger[] = [];
        gsap.utils.toArray<HTMLElement>("[data-panel]").forEach((panel) => {
          const img = panel.querySelector("[data-parallax-img]");
          if (!img) return;
          const drift = gsap.fromTo(
            img,
            { xPercent: 6 },
            {
              xPercent: -6,
              ease: "none",
              scrollTrigger: {
                trigger: panel,
                containerAnimation: tween,
                start: "left right",
                end: "right left",
                scrub: true,
              },
            },
          );
          parallax.push(drift.scrollTrigger!);
        });

        // The images follow the track's updates, but a refresh places the track
        // silently. On Back the page returns already scrolled, so without this
        // they would keep their starting position until the next scroll.
        const syncParallax = () => parallax.forEach((st) => st.update(false, false, true));
        ScrollTrigger.addEventListener("refresh", syncParallax);
        return () => ScrollTrigger.removeEventListener("refresh", syncParallax);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="activities"
      data-thread="pin"
      aria-labelledby="activities-title"
      className="relative bg-[#f1efe6] text-ivory"
    >
      <div
        data-pin
        className="bg-atmosphere-dark grain relative lg:h-[100svh] lg:overflow-hidden motion-reduce:lg:h-auto motion-reduce:lg:overflow-x-auto"
      >
        <div
          data-track
          className="container-x flex flex-col lg:h-full lg:w-max lg:max-w-none lg:flex-row lg:items-stretch lg:gap-[4vw] lg:pr-[8vw]"
        >
          {/* Intro panel */}
          <div className="flex shrink-0 flex-col justify-center pt-24 pb-6 lg:w-[min(38vw,34rem)] lg:py-0">
            <SectionHeading
              id="activities-title"
              index="02"
              eyebrow="What we do"
              title="Where ideas meet"
              accent="inquiry."
              tone="light"
              description={description}
            />
            <p className="mt-10 hidden items-center gap-3 text-xs uppercase tracking-[0.24em] text-ivory/75 lg:flex motion-reduce:lg:hidden">
              Scroll to explore
              <ArrowRight className="motion-decor size-4 animate-pulse" aria-hidden="true" />
            </p>
          </div>

          {items.map((a, i) => (
            <Panel key={i} a={a} i={i} />
          ))}

          {/* Closing panel */}
          <div className="flex shrink-0 flex-col justify-center pt-6 pb-24 lg:w-[min(36vw,30rem)] lg:py-0">
            <p className="font-serif text-[clamp(1.8rem,2.8vw,2.8rem)] leading-tight">
              Every activity begins with a <em className="text-gradient-mint">question.</em>
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/events" variant="light">
                See events
              </ButtonLink>
              <ButtonLink href="/publications" variant="ghost">
                Read publications
              </ButtonLink>
            </div>
          </div>
        </div>

        {/* Horizontal progress */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-8 hidden lg:block motion-reduce:lg:hidden">
          <div className="container-x">
            <div className="h-px bg-ivory/15">
              <div
                data-activities-progress
                className="h-px origin-left scale-x-0 bg-[linear-gradient(90deg,var(--color-mint),var(--color-crimson))]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
