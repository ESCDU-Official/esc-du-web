"use client";

import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Eyebrow } from "@/components/ui/section-heading";
import { gsap, MEDIA, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { economicWords } from "@/content/site";

type Tone = "solid" | "outline" | "mint" | "crimson";

/**
 * Desktop field layout. x/y: % of the stage. z: resting depth in px (negative
 * recedes). dz: how far the term travels toward (+) or away from (−) the
 * viewer in its own loop. size: vw. Far terms are blurred and dimmed; the
 * centre is kept clear for the heading.
 */
const FIELD: { x: number; y: number; z: number; dz: number; size: number; tone: Tone; dur: number }[] = [
  { x: 20, y: 15, z: 90, dz: -220, size: 7.2, tone: "solid", dur: 17 },     // Economics
  { x: 76, y: 13, z: -240, dz: 260, size: 5.4, tone: "outline", dur: 19 },  // Inflation
  { x: 83, y: 45, z: 150, dz: -260, size: 7, tone: "mint", dur: 14 },     // GDP
  { x: 11, y: 47, z: -480, dz: 320, size: 5.6, tone: "solid", dur: 21 },    // Development
  { x: 72, y: 85, z: 40, dz: -200, size: 5.2, tone: "outline", dur: 16 },   // Elasticity
  { x: 25, y: 84, z: -150, dz: 240, size: 5.6, tone: "solid", dur: 18 },    // Equilibrium
  { x: 50, y: 7, z: -680, dz: 380, size: 4.8, tone: "mint", dur: 23 },      // Fiscal Policy
  { x: 50, y: 95, z: -760, dz: 360, size: 6, tone: "outline", dur: 25 },    // Globalization
  { x: 83, y: 68, z: -580, dz: 340, size: 4.4, tone: "solid", dur: 22 },    // Sustainability
  { x: 9, y: 28, z: -900, dz: 420, size: 4.8, tone: "outline", dur: 24 },   // Econometrics
  { x: 88, y: 27, z: -860, dz: 400, size: 4.2, tone: "solid", dur: 26 },    // Monetary Policy
  { x: 15, y: 67, z: 20, dz: -180, size: 3.2, tone: "crimson", dur: 15 },   // Opportunity Cost
  { x: 71, y: 21, z: -1100, dz: 440, size: 4, tone: "outline", dur: 27 },   // Scarcity
  { x: 29, y: 22, z: -1000, dz: 420, size: 3.6, tone: "solid", dur: 20 },   // Game Theory
  { x: 63, y: 75, z: -980, dz: 420, size: 3.8, tone: "mint", dur: 22 },     // Externalities
  { x: 38, y: 73, z: -1150, dz: 460, size: 3.4, tone: "outline", dur: 28 }, // Comparative Advantage
];

const TONE: Record<Tone, string> = {
  solid: "text-ivory",
  outline: "text-outline text-ivory/80",
  mint: "text-mint",
  crimson: "text-crimson",
};

/** Organic blob outlines (same command structure so SMIL can morph between them). */
const BLOB = [
  "M300,90 C410,90 510,170 510,290 C510,410 420,510 300,510 C180,510 90,420 90,300 C90,180 190,90 300,90Z",
  "M310,70 C440,100 530,190 500,310 C470,430 400,530 280,500 C160,470 70,400 100,280 C130,160 180,40 310,70Z",
  "M290,100 C400,70 540,160 520,300 C500,440 410,490 300,520 C190,550 80,420 80,300 C80,180 180,130 290,100Z",
];

/** Terms shown on small screens, as stacked kinetic rows. */
const MOBILE_COUNT = 10;

/**
 * Economic Words. Opening (one scrubbed timeline, reversible): a dark droplet
 * lands on the page and spreads until it fills the section (a scaled circle —
 * compositor-only, unlike an animated clip-path, which repainted the whole 3D
 * field every frame); the atmosphere, blob and ripples settle in; the terms
 * then emerge out of depth, nearest the droplet first; the heading rises last.
 * Initial states are set in CSS for motion users, so nothing flashes before
 * hydration. Each term loops toward and away from the viewer (CSS), the field
 * parallaxes with scroll and tilts toward the pointer; the loops pause while
 * the section is off-screen. Small screens get stacked rows instead.
 */
export function EconomicWords() {
  const ref = useRef<HTMLElement>(null);
  const blobRef = useRef<SVGSVGElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const rotateY = useTransform(sx, (v) => v * 9);
  const rotateX = useTransform(sy, (v) => v * -6);

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };

  useGSAP(
    () => {
      const section = ref.current!;
      const blob = blobRef.current!;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Continuous loops (CSS depth drift, ripples, SMIL morph) run only while
      // the section is on screen.
      blob.pauseAnimations();
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: ({ isActive }) => {
          section.classList.toggle("is-live", isActive);
          if (isActive && !reduced) blob.unpauseAnimations();
          else blob.pauseAnimations();
        },
      });

      const mm = gsap.matchMedia();
      mm.add(
        { motion: MEDIA.anyMotion, desktop: "(min-width: 1024px)" },
        (ctx) => {
          const { motion: moving, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
          if (!moving) return;

          // ——— Opening ———
          const ORIGIN_Y = 0.12; // droplet lands 12vh below the section top
          const SOLID_R = 80 * 0.88; // solid radius of the 160px droplet
          const coverScale = () => {
            const r = section.getBoundingClientRect();
            const oy = window.innerHeight * ORIGIN_Y;
            return (Math.hypot(r.width / 2, Math.max(oy, r.height - oy)) / SOLID_R) * 1.04;
          };
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: section,
              start: "top 88%",
              end: desktop ? "top 5%" : "top 15%",
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          });
          tl.fromTo("[data-drop-circle]", { scale: 0.15 }, { scale: coverScale, duration: 0.6, ease: "power3.in" }, 0)
            .fromTo("[data-drop-bg]", { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.5)
            .fromTo("[data-blob-wrap]", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.4, ease: "power2.out" }, 0.3)
            .fromTo("[data-ripples]", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.4)
            .fromTo("[data-lex-eyebrow]", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.15 }, 0.55)
            .fromTo(
              "[data-lex-word]",
              { yPercent: 122, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.22, stagger: 0.035, ease: "power3.out" },
              0.6,
            )
            .fromTo("[data-lex-desc]", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.15 }, 0.8);

          if (desktop) {
            // Terms emerge from depth, ordered by distance from the droplet.
            const terms = gsap.utils.toArray<HTMLElement>("[data-emerge]");
            const rank = terms
              .map((el, i) => ({ el, d: Math.hypot(FIELD[i].x - 50, FIELD[i].y - ORIGIN_Y * 100) }))
              .sort((a, b) => a.d - b.d);
            rank.forEach(({ el }, order) => {
              const text = el.firstElementChild as HTMLElement;
              const at = 0.32 + order * 0.028;
              tl.fromTo(el, { z: -900 }, { z: 0, duration: 0.4, ease: "power3.out" }, at).fromTo(
                text,
                { opacity: 0 },
                { opacity: Number(text.dataset.opacity), duration: 0.28 },
                at,
              );
            });

            // Field parallax through the whole pass (separate, continuous).
            const para = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true },
            });
            gsap.utils.toArray<HTMLElement>("[data-term]").forEach((el) => {
              const depth = (Number(el.dataset.z) + 1200) / 1400; // 0 (far) … ~1 (near)
              para.fromTo(
                el,
                { y: 40 + depth * 170, scale: 0.92 },
                { y: -(40 + depth * 170), scale: 1 + depth * 0.12 },
                0,
              );
            });
            para.fromTo("[data-blob]", { scale: 0.8, rotate: -12 }, { scale: 1.12, rotate: 14 }, 0);
          } else {
            // Small screens: rows fade in as they arrive and slide alternately.
            gsap.utils.toArray<HTMLElement>("[data-row]").forEach((el, i) => {
              const dir = i % 2 ? 1 : -1;
              gsap.fromTo(
                el,
                { xPercent: -8 * dir },
                {
                  xPercent: 8 * dir,
                  ease: "none",
                  scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
                },
              );
              gsap.fromTo(
                el.firstElementChild,
                { opacity: 0, y: 24 },
                {
                  opacity: 1,
                  y: 0,
                  ease: "none",
                  scrollTrigger: { trigger: el, start: "top 98%", end: "top 72%", scrub: true },
                },
              );
            });
          }
        },
      );

      return () => mm.revert();
    },
    { scope: ref },
  );

  const { terms } = economicWords;
  // Initial states for visitors who allow motion (the opening animates from
  // exactly these values; reduced motion sees the finished composition).
  const hiddenUntilOpened = "motion-safe:opacity-0";

  return (
    <section
      ref={ref}
      id="lexicon"
      data-thread="dark"
      data-lexicon
      aria-labelledby="lexicon-title"
      onPointerMove={onPointerMove}
      className="relative bg-[#f1efe6]"
    >
      <div className="relative overflow-hidden text-ivory">
        {/* the droplet (scaled to cover) and the atmosphere it becomes */}
        <div
          data-drop-circle
          aria-hidden="true"
          className="pointer-events-none absolute top-[calc(12vh-80px)] left-[calc(50%-80px)] size-40 rounded-full bg-[radial-gradient(closest-side,#0f3d27_88%,transparent)] will-change-transform motion-reduce:hidden"
          style={{ transform: "scale(0.15)" }}
        />
        <div
          data-drop-bg
          aria-hidden="true"
          className={`bg-atmosphere-dark grain pointer-events-none absolute inset-0 ${hiddenUntilOpened}`}
        />

        {/* Morphing organic shape behind the heading */}
        <div
          data-blob-wrap
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center ${hiddenUntilOpened}`}
        >
          <svg ref={blobRef} data-blob viewBox="0 0 600 600" className="w-[min(120vw,760px)] opacity-80 lg:w-[min(54vw,820px)]">
            <defs>
              <radialGradient id="lexicon-blob" cx="40%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#238A4C" stopOpacity="0.55" />
                <stop offset="60%" stopColor="#175B3A" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#0a1f15" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path d={BLOB[0]} fill="url(#lexicon-blob)">
              <animate
                attributeName="d"
                dur="18s"
                repeatCount="indefinite"
                calcMode="spline"
                keyTimes="0;0.33;0.66;1"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
                values={`${BLOB[0]};${BLOB[1]};${BLOB[2]};${BLOB[0]}`}
              />
            </path>
          </svg>
        </div>

        {/* Ripples spreading from where the droplet landed */}
        <div data-ripples aria-hidden="true" className={`pointer-events-none absolute inset-0 ${hiddenUntilOpened}`}>
          {[0, 1, 2].map((k) => (
            <span
              key={k}
              className="motion-decor absolute top-1/2 left-1/2 aspect-square w-[70vw] animate-ripple rounded-full border border-mint/15 opacity-0 lg:w-[38vw]"
              style={{ animationDelay: `${k * 1.8}s` }}
            />
          ))}
        </div>

        {/* ——— Desktop: 3D word field ——— */}
        <div
          aria-hidden="true"
          className="relative hidden h-[125svh] min-h-[780px] overflow-hidden [perspective:1100px] lg:block"
        >
          <motion.div className="absolute inset-0 [transform-style:preserve-3d]" style={{ rotateX, rotateY }}>
            {FIELD.map((f, i) => {
              const opacity = f.z < -600 ? 0.25 : f.z < -250 ? 0.55 : 0.95;
              return (
                <div
                  key={terms[i]}
                  data-term
                  data-z={f.z}
                  className="absolute [transform-style:preserve-3d]"
                  style={{ left: `${f.x}%`, top: `${f.y}%` }}
                >
                  <div data-emerge className="[transform-style:preserve-3d]">
                    <span
                      data-opacity={opacity}
                      className={`lex-term motion-decor absolute block -translate-x-1/2 -translate-y-1/2 animate-depth font-serif leading-none font-light tracking-[-0.035em] whitespace-nowrap select-none ${TONE[f.tone]} motion-safe:opacity-0 motion-reduce:opacity-(--rest-opacity)`}
                      style={
                        {
                          fontSize: `${f.size}vw`,
                          transform: `translate3d(0,0,${f.z}px)`,
                          "--rest-opacity": opacity,
                          "--z": `${f.z}px`,
                          "--dz": `${f.dz}px`,
                          "--dx": `${(i % 2 ? 1 : -1) * (12 + (i % 5) * 6)}px`,
                          "--dy": `${(i % 3 ? -1 : 1) * (8 + (i % 4) * 5)}px`,
                          "--depth-dur": `${f.dur}s`,
                          "--depth-delay": `${-i * 2.3}s`,
                        } as React.CSSProperties
                      }
                    >
                      {terms[i]}
                    </span>
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* ——— Heading (centred over the field on desktop, on top on mobile) ——— */}
        <div className="relative z-10 px-6 pt-28 pb-10 text-center sm:pt-36 lg:pointer-events-none lg:absolute lg:inset-0 lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10 hidden h-[46vh] w-[52vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(10_31_21/0.7),transparent)] lg:block"
          />
          <div data-lex-eyebrow className={`flex justify-center ${hiddenUntilOpened}`}>
            <Eyebrow tone="light" ripple>
              {economicWords.eyebrow}
            </Eyebrow>
          </div>
          <h2
            id="lexicon-title"
            className="mx-auto mt-6 max-w-3xl font-serif text-[clamp(min(2.4rem,12vw),5.4vw,5rem)] leading-[1.02] font-normal tracking-[-0.025em] text-balance"
          >
            {[...economicWords.title.split(" ").map((w) => ({ w, accent: false })), { w: economicWords.accent, accent: true }].map(
              ({ w, accent }, i, arr) => (
                <span key={i} className="-mx-[0.08em] -mt-[0.1em] -mb-[0.1em] inline-block overflow-hidden px-[0.08em] pt-[0.1em] pb-[0.22em] align-bottom">
                  <span
                    data-lex-word
                    className={`inline-block ${accent ? "text-gradient-mint -mr-[0.05em] -mb-[0.14em] -ml-[0.06em] pr-[0.1em] pb-[0.14em] pl-[0.06em] italic" : ""} ${hiddenUntilOpened}`}
                  >
                    {w}
                  </span>
                  {i < arr.length - 1 && "\u00A0"}
                </span>
              ),
            )}
          </h2>
          <p
            data-lex-desc
            className={`mx-auto mt-5 max-w-md text-base leading-relaxed text-ivory/70 [text-shadow:0_2px_24px_rgb(10_31_21/0.9)] ${hiddenUntilOpened}`}
          >
            {economicWords.description}
          </p>
        </div>

        {/* ——— Small screens: stacked kinetic rows ——— */}
        <ul aria-hidden="true" className="relative flex flex-col gap-1 overflow-hidden pb-28 lg:hidden">
          {terms.slice(0, MOBILE_COUNT).map((t, i) => {
            const tone = FIELD[i].tone;
            return (
              <li
                key={t}
                data-row
                className={`font-serif leading-[1.05] font-light tracking-[-0.035em] whitespace-nowrap ${
                  i % 2 ? "self-end pr-6" : "self-start pl-6"
                } ${TONE[tone]} ${i % 3 === 2 ? "opacity-45" : ""}`}
                style={{ fontSize: `${Math.min(15, 150 / t.length)}vw` }}
              >
                <span className={`block ${hiddenUntilOpened}`}>{t}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
