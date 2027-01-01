import { Reveal } from "@/components/motion/reveal";
import { RevealWords } from "@/components/motion/kinetic-text";
import { RippleDot } from "@/components/motion/ripple-dot";

/** Editorial eyebrow: index number + label, separated by a hairline. */
export function Eyebrow({
  index,
  children,
  tone = "dark",
  ripple = false,
}: {
  index?: string;
  children: React.ReactNode;
  tone?: "dark" | "light";
  /** Adds a droplet that ripples once when the eyebrow enters the viewport. */
  ripple?: boolean;
}) {
  const muted = tone === "dark" ? "text-charcoal/70" : "text-ivory/75";
  const rule = tone === "dark" ? "bg-charcoal/20" : "bg-ivory/25";
  return (
    <p className={`flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em] ${muted}`}>
      {ripple && <RippleDot />}
      {index && <span className={tone === "dark" ? "text-crimson-ink" : "text-blush"}>{index}</span>}
      <span className={`h-px w-8 ${rule}`} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/**
 * Section heading: eyebrow, a title whose words rise through masks, and an
 * optional italic gradient `accent` phrase at the end of the title.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  accent,
  description,
  tone = "dark",
  className = "",
  id,
  ripple,
  underline = true,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  accent?: string;
  description?: string;
  tone?: "dark" | "light";
  className?: string;
  id?: string;
  ripple?: boolean;
  /** Crimson stroke drawn under the accent phrase once it has risen into place. */
  underline?: boolean;
}) {
  return (
    <div className={className}>
      <Reveal>
        <Eyebrow index={index} tone={tone} ripple={ripple}>
          {eyebrow}
        </Eyebrow>
      </Reveal>
      <h2
        id={id}
        className="mt-6 max-w-4xl font-serif text-[clamp(min(2.4rem,12vw),5.6vw,5rem)] leading-[1.02] font-normal tracking-[-0.025em] text-balance"
      >
        <RevealWords
          text={title}
          accent={accent}
          accentClassName={tone === "dark" ? "text-gradient-forest" : "text-gradient-mint"}
          underline={underline}
        />
      </h2>
      {description && (
        <Reveal delay={0.2}>
          <p
            className={`mt-6 max-w-xl text-base leading-relaxed ${tone === "dark" ? "text-charcoal/70" : "text-ivory/70"}`}
          >
            {description}
          </p>
        </Reveal>
      )}
    </div>
  );
}
