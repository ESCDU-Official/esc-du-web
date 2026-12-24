"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { EASE } from "@/components/motion/reveal";

/**
 * Words slide up through individual masks when scrolled into view.
 * `accent` words follow in italic with a gradient fill.
 */
export function RevealWords({
  text,
  accent,
  accentClassName = "text-gradient-forest",
  className = "",
  delay = 0,
  stagger = 0.06,
  underline = false,
}: {
  text: string;
  accent?: string;
  accentClassName?: string;
  className?: string;
  delay?: number;
  stagger?: number;
  /** Draw a crimson hand-drawn stroke under the last accent word (as on the hero's "graphs."). */
  underline?: boolean;
}) {
  const words = [
    ...text.split(" ").map((w) => ({ w, accent: false })),
    ...(accent ? accent.split(" ").map((w) => ({ w, accent: true })) : []),
  ].filter((x) => x.w);

  return (
    <motion.span
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      {words.map(({ w, accent: isAccent }, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className={`relative inline-block ${isAccent ? `italic pr-[0.05em] ${accentClassName}` : ""}`}
            variants={{
              hidden: { y: "110%", rotate: 3 },
              show: { y: "0%", rotate: 0, transition: { duration: 1, ease: EASE } },
            }}
          >
            {w}
            {underline && isAccent && i === words.length - 1 && (
              <svg
                aria-hidden="true"
                viewBox="0 0 300 20"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-[0.04em] left-0 h-[0.1em] w-[92%] text-crimson"
              >
                <motion.path
                  d="M3 14 C 70 4, 150 3, 297 9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  variants={{
                    hidden: { pathLength: 0 },
                    show: { pathLength: 1, transition: { duration: 0.9, ease: EASE, delay: 0.55 } },
                  }}
                />
              </svg>
            )}
          </motion.span>
          {i < words.length - 1 && " "}
        </span>
      ))}
    </motion.span>
  );
}

/**
 * A statement whose words light up one after another as it scrolls through
 * the viewport (scrubbed, so it reverses on the way back up).
 */
export function ScrollHighlight({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useGSAP(
    () => {
      gsap.fromTo(
        "[data-hl]",
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.1,
          scrollTrigger: { trigger: ref.current, start: "top 85%", end: "bottom 50%", scrub: true },
        },
      );
    },
    { scope: ref },
  );
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <span key={i}>
          <span data-hl>{w}</span>{" "}
        </span>
      ))}
    </p>
  );
}

/**
 * The ESCDU motif — axes and a rising curve, as in the logo — drawn as the
 * element scrolls into view. Use as a connecting line between sections.
 *
 * Restored to its original implementation (Motion scroll progress): it
 * measures its own position as it scrolls, so it stays correct in the
 * persistent footer across client-side navigations.
 */
export function CurveMotif({
  className = "",
  axisClassName = "stroke-forest/40",
}: {
  className?: string;
  axisClassName?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref as unknown as React.RefObject<HTMLElement | null>,
    offset: ["start 0.95", "end 0.45"],
  });
  const axis = useTransform(scrollYProgress, [0, 0.6], [0, 1]);
  const curve = useTransform(scrollYProgress, [0.25, 1], [0, 1]);
  return (
    <svg ref={ref} viewBox="0 0 200 220" fill="none" aria-hidden="true" className={className}>
      <motion.path
        d="M32 6 H48 M32 6 V196 H186 V178"
        className={axisClassName}
        strokeWidth="3"
        style={{ pathLength: axis }}
      />
      <motion.path
        d="M8 214 C70 180 140 120 168 30"
        stroke="#d94b50"
        strokeWidth="5"
        strokeLinecap="round"
        style={{ pathLength: curve }}
      />
    </svg>
  );
}
