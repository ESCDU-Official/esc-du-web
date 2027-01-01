"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowDown } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EASE } from "@/components/motion/reveal";
import { HeroCanvas } from "@/components/hero/hero-canvas";
import { CurveGlyph } from "@/components/ui/curve-glyph";
import { gsap, MEDIA, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { setHeroBehindNav } from "@/lib/hero-state";
import { brand, hero, site, type HomepageContent } from "@/content/site";

/**
 * Desktop logo geometry. The mark is laid out at its FINAL size (its axes
 * frame the viewport) and starts scaled down inside the lens on the right.
 * Rendering large and scaling down keeps the official PNG crisp.
 * Keep in sync with the CSS start state (--mark-start) on [data-hero-mark].
 */
const MARK_START = { x: 0.24, y: 0.02, scale: 0.34 }; // x/y: fractions of the viewport

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 1, ease: EASE, delay },
});

/**
 * The motto, set in two lines: a roman statement and its italic answer.
 * Words rise through masks on load; a crimson stroke underlines "graphs."
 */
function Motto() {
  let n = 0;
  return (
    <>
      {site.motto.map((line, li) => (
        <span key={line} data-hero-line={li} className={`relative block ${li === 1 ? "italic lg:pl-[0.9em]" : ""}`}>
          {line.split(" ").map((word, wi, arr) => {
            const delay = 0.55 + n++ * 0.075 + li * 0.12;
            const isGraphs = li === 1 && wi === arr.length - 1;
            return (
              <span key={wi} className="-mx-[0.08em] -mt-[0.1em] -mb-[0.1em] inline-block overflow-hidden px-[0.08em] pt-[0.1em] pb-[0.22em] align-bottom">
                <motion.span
                  className={`relative inline-block ${li === 1 ? "text-gradient-mint -mr-[0.05em] -mb-[0.14em] -ml-[0.06em] pr-[0.09em] pb-[0.14em] pl-[0.06em]" : ""}`}
                  initial={{ y: "122%", rotate: 4 }}
                  animate={{ y: "0%", rotate: 0 }}
                  transition={{ duration: 1.1, ease: EASE, delay }}
                >
                  {word}
                  {isGraphs && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 300 20"
                      preserveAspectRatio="none"
                      className="absolute bottom-[0.12em] left-[0.06em] h-[0.11em] w-[calc((100%-0.11em)*0.96)] text-crimson"
                    >
                      <motion.path
                        d="M3 14 C 70 4, 150 3, 297 9"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, ease: EASE, delay: 1.7 }}
                      />
                    </svg>
                  )}
                </motion.span>
                {wi < arr.length - 1 && " "}
              </span>
            );
          })}
        </span>
      ))}
    </>
  );
}

/**
 * Hero — "the lens". A dark pine atmosphere with layered light, a receding
 * data floor and a live line graph; the official ESCDU mark sits inside a
 * glass lens. On scroll (desktop, pinned + scrubbed) the motto parts, the lens
 * opens like an aperture and the mark grows until its axes frame the page,
 * where the closing statement is written. Every step reverses on scroll-up.
 */
export function Hero({ lead }: HomepageContent["hero"]) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.desktopMotion, () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "+=150%",
            pin: true,
            // Light smoothing only: the scene should answer the wheel, not trail it.
            scrub: 0.35,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // 1 — the motto parts: lines slide apart, supporting copy lifts away.
        tl.to("[data-hero-line='0']", { xPercent: -16, opacity: 0, duration: 0.4, ease: "power1.in" }, 0)
          .to("[data-hero-line='1']", { xPercent: 12, opacity: 0, duration: 0.4, ease: "power1.in" }, 0.03)
          .to("[data-hero-fade]", { y: -60, opacity: 0, duration: 0.3, stagger: 0.03 }, 0)
          .to("[data-hero-rail]", { opacity: 0, duration: 0.2 }, 0)
          // 2 — the plotted field recedes as the aperture opens; light pools at centre.
          .to("[data-hero-canvas]", { opacity: 0, scale: 1.12, duration: 0.55, ease: "power1.in" }, 0)
          .to("[data-hero-pool]", { xPercent: -30, scale: 1.35, duration: 0.65, ease: "power2.inOut" }, 0.04)
          // 3 — the lens opens and the mark takes the stage.
          .to("[data-hero-lens]", { scale: 1.7, opacity: 0, duration: 0.42, ease: "power2.in" }, 0.06)
          .fromTo(
            "[data-hero-mark]",
            {
              x: () => window.innerWidth * MARK_START.x,
              y: () => window.innerHeight * MARK_START.y,
              scale: MARK_START.scale,
            },
            { x: 0, y: 0, scale: 1, duration: 0.6, ease: "power2.inOut" },
            0.06,
          )
          .to("[data-hero-glow]", { opacity: 0.5, scale: 1.25, duration: 0.6, ease: "power2.inOut" }, 0.06)
          // 4 — text is written inside the axes, at coordinated beats.
          .fromTo("[data-hero-kicker]", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.12 }, 0.52)
          .fromTo(
            "[data-hero-statement] [data-word]",
            // y: 0 — on Back, the page returns with its old offset still inline;
            // without this GSAP would add it a second time.
            { y: 0, yPercent: 122, opacity: 0 },
            { y: 0, yPercent: 0, opacity: 1, stagger: 0.025, duration: 0.2, ease: "power3.out" },
            0.58,
          )
          .fromTo("[data-hero-signature]", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.15 }, 0.82);
      });

      // Smaller screens: no pinning. The mark grows (and shrinks back) as the
      // hero scrolls away, and the lens opens with it.
      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        const st = { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: true };
        gsap.fromTo(
          "[data-hero-mark]",
          { scale: 1, y: 0 },
          { scale: 1.45, y: () => window.innerHeight * 0.08, ease: "none", scrollTrigger: st },
        );
        gsap.to("[data-hero-lens]", { scale: 1.6, opacity: 0, ease: "none", scrollTrigger: { ...st, end: "60% top" } });
      });

      // Tell the navbar when the hero has really left it: created after the
      // pin above (and refreshed after it), so the hero zone's height always
      // includes the pinned sequence. The bar stays transparent — never
      // covering the expanding logo — until the hero's bottom edge passes
      // beneath the (compact, 64px) bar.
      const behindNav = ScrollTrigger.create({
        trigger: zoneRef.current,
        start: "top bottom",
        end: "bottom 64px",
        refreshPriority: -1,
        onToggle: (self) => setHeroBehindNav(self.isActive),
        onRefresh: (self) => setHeroBehindNav(self.isActive),
      });
      setHeroBehindNav(behindNav.isActive);

      return () => {
        mm.revert();
        setHeroBehindNav(false);
      };
    },
    { scope: zoneRef },
  );

  return (
    <div id="hero-zone" ref={zoneRef}>
      <section
        ref={sectionRef}
        aria-labelledby="hero-title"
        className="grain relative isolate flex min-h-[max(100svh,640px)] flex-col overflow-hidden lg:h-[100svh] bg-[#06120c] text-ivory"
      >
        {/* ——— Atmosphere: layered light, no filters ——— */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-30">
          {/* pine pool of light behind the lens (travels to centre on scroll) */}
          <div
            data-hero-pool
            className="absolute top-[-10%] left-[30%] h-[120%] w-[85%] bg-[radial-gradient(closest-side,#17492f_0%,#0e3020_42%,transparent_100%)]"
          />
          {/* emerald wash from the upper left */}
          <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_6%_0%,rgb(35_138_76/0.32),transparent_70%)]" />
          {/* slow light sheen: a conic gradient turning on the compositor */}
          <div className="absolute top-1/2 left-[72%] aspect-square w-[150vmax] -translate-x-1/2 -translate-y-1/2 [mask-image:radial-gradient(closest-side,black,transparent)]">
            <div className="motion-decor h-full w-full animate-sheen bg-[conic-gradient(from_0deg,transparent_0deg,rgb(35_138_76/0.16)_24deg,transparent_60deg,rgb(169_219_187/0.07)_150deg,transparent_190deg,rgb(23_91_58/0.2)_260deg,transparent_310deg)]" />
          </div>
          {/* warm crimson ember, very low */}
          <div className="absolute inset-0 bg-[radial-gradient(40%_35%_at_96%_100%,rgb(217_75_80/0.10),transparent_70%)]" />
          {/* vignette into near-black */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_55%_45%,transparent_55%,rgb(3_8_5/0.75)_100%)]" />
        </div>

        {/* ——— Plotted field: grid, curves and series around the lens ——— */}
        <div data-hero-canvas className="pointer-events-none absolute inset-0 origin-[74%_52%]">
          <HeroCanvas />
        </div>

        {/* ——— The mark, inside its lens ——— */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-start justify-center pt-[10svh] lg:items-center lg:pt-0"
        >
          <div
            data-hero-mark
            className="relative aspect-[862/951] h-[22svh] will-change-transform [transform:var(--mark-start)] sm:h-[30svh] lg:h-[112vh] lg:[--mark-start:translate(24vw,2vh)_scale(0.34)]"
          >
            <div
              data-hero-glow
              className="absolute -inset-[30%] rounded-full bg-[radial-gradient(closest-side,rgb(169_219_187/0.22),rgb(35_138_76/0.12)_45%,transparent_72%)] opacity-90"
            />
            {/* glass lens: translucent fill, hairline rims and a travelling highlight */}
            <div
              data-hero-lens
              className="absolute top-1/2 left-1/2 aspect-square w-[128%] -translate-x-1/2 -translate-y-1/2"
            >
              <div className="absolute inset-0 rounded-full border border-mint/15 bg-[radial-gradient(circle_at_32%_26%,rgb(247_245_239/0.10),rgb(169_219_187/0.035)_38%,rgb(6_18_12/0.15)_72%)] shadow-[inset_0_1px_0_rgb(247_245_239/0.08)]" />
              <div className="absolute inset-[9%] rounded-full border border-ivory/[0.06]" />
              <div className="motion-decor absolute inset-0 animate-spin-slow rounded-full bg-[conic-gradient(from_210deg,transparent_0deg,rgb(247_245_239/0.55)_18deg,transparent_48deg,transparent_200deg,rgb(169_219_187/0.35)_220deg,transparent_250deg)] [mask-image:radial-gradient(farthest-side,transparent_calc(100%-1.5px),black_calc(100%-1px))]" />
              {[0, 1, 2].map((k) => (
                <span
                  key={k}
                  className="motion-decor absolute top-1/2 left-1/2 aspect-square w-[62%] animate-ripple rounded-full border border-mint/30 opacity-0"
                  style={{ animationDelay: `${k * 1.8}s` }}
                />
              ))}
            </div>
            <motion.div
              className="relative h-full w-full"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.6, ease: EASE, delay: 0.5 }}
            >
              <div className="motion-decor h-full w-full animate-float">
                <Image
                  src={brand.mark.src}
                  alt=""
                  width={brand.mark.width}
                  height={brand.mark.height}
                  preload
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>
            </motion.div>
          </div>
        </div>

        {/* ——— Text written inside the logo's axes (desktop sequence) ——— */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden items-center justify-center lg:flex">
          <div className="relative aspect-[862/951] h-[112vh]">
            <p
              data-hero-kicker
              className="absolute top-[18%] left-[19%] flex items-center gap-3 text-xs font-medium uppercase tracking-[0.26em] text-mint opacity-0"
            >
              <span className="h-px w-8 bg-crimson" />
              {site.name} · {site.university}
            </p>
            <p
              data-hero-statement
              className="absolute top-[22%] left-[19%] w-[44%] font-serif text-[clamp(2.2rem,4.6vh,3.6rem)] leading-[1.04] font-light tracking-[-0.025em]"
            >
              {hero.closingStatement.split(" ").map((w, i) => (
                <span key={i} className="-mx-[0.08em] -mt-[0.1em] -mb-[0.1em] inline-block overflow-hidden px-[0.08em] pt-[0.1em] pb-[0.2em] align-bottom">
                  <span data-word className="inline-block opacity-0">
                    {w}&nbsp;
                  </span>
                </span>
              ))}
            </p>
            <div data-hero-signature className="absolute top-[74%] left-[46%] w-[42%] opacity-0">
              <Image
                src={brand.logoLight.src}
                alt=""
                width={brand.logoLight.width}
                height={brand.logoLight.height}
                className="h-auto w-full"
              />
            </div>
          </div>
        </div>

        {/* ——— Copy ——— */}
        <div className="container-x relative flex grow flex-col justify-end pt-24 pb-28 sm:pb-32 lg:justify-center lg:pt-16 lg:pb-24">
          <div className="max-w-[46rem] lg:max-w-[54vw]">
            <div data-hero-fade>
              <motion.p
                {...fadeUp(0.35)}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] font-medium uppercase tracking-[0.26em] text-ivory/70 sm:text-xs"
              >
                <span className="inline-block h-px w-8 bg-crimson" aria-hidden="true" />
                {site.name}
                <span aria-hidden="true" className="text-ivory/35">
                  ·
                </span>
                Est. {site.established}
              </motion.p>
            </div>

            <h1
              id="hero-title"
              className="relative isolate mt-6 font-serif text-[clamp(min(2.6rem,13vw),6.3vw,6.6rem)] leading-[0.98] font-light tracking-[-0.026em] [font-variation-settings:'SOFT'_30] lg:mt-8"
            >
              <span className="sr-only">
                {site.name}, {site.university}.{" "}
              </span>
              <Motto />
            </h1>

            <div data-hero-fade>
              <motion.p
                {...fadeUp(1.25)}
                className="mt-7 max-w-[26rem] text-[0.95rem] leading-[1.7] text-ivory/70 sm:text-[1.05rem] lg:mt-10"
              >
                {lead}
              </motion.p>
            </div>

            <div data-hero-fade>
              <motion.div {...fadeUp(1.4)} className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:mt-10">
                <ButtonLink href="/about" variant="light" className="justify-between sm:justify-start">
                  Discover Our Story
                </ButtonLink>
                <ButtonLink href="#activities" variant="ghost" className="justify-between sm:justify-start">
                  Explore Our Activities
                </ButtonLink>
              </motion.div>
            </div>
          </div>
        </div>

        {/* ——— Rail: continuous concept ticker ——— */}
        {/* GSAP fades the wrapper on scroll; Motion only plays the entrance inside it. */}
        <div data-hero-rail className="absolute inset-x-0 bottom-0">
          <motion.div {...fadeUp(1.7)} className="border-t border-ivory/10 bg-night/50">
            <div className="flex items-center">
              <div className="relative min-w-0 flex-1 overflow-hidden py-3.5 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
                <div className="motion-decor flex w-max animate-marquee-slow" aria-hidden="true">
                  {[0, 1].map((copy) => (
                    <ul key={copy} className="flex shrink-0 items-center">
                      {hero.concepts.map((c) => (
                        <li
                          key={c}
                          className="flex items-center gap-3 pr-10 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ivory/60"
                        >
                          <CurveGlyph className="h-3.5 w-3.5 text-mint/70" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
              <a
                href="#intro"
                className="hidden shrink-0 items-center gap-2 border-l border-ivory/10 px-6 py-3.5 text-[0.68rem] uppercase tracking-[0.22em] text-ivory/60 transition-colors hover:text-ivory sm:inline-flex"
              >
                Scroll
                <ArrowDown className="motion-decor size-3.5 animate-bounce" aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
