import Link from "next/link";
import { ArrowUpRight, Construction } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import { CurveMotif, RevealWords } from "@/components/motion/kinetic-text";
import type { NavLink } from "@/content/site";
import { NotListed } from "./not-listed";

/**
 * Minimal page shell for routes whose content is still being written.
 * Reuses the site's typography and colour system; replace per-route once
 * real content exists.
 */
export function PagePlaceholder({
  eyebrow,
  title,
  description,
  links,
  linksLabel,
  back = { label: "Back to the homepage", href: "/" },
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  /** Pages under this one, listed as an index. */
  links?: NavLink[];
  linksLabel?: string;
  back?: NavLink;
  /** The page's content, once it has some. Replaces the "under development" note. */
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby="page-title"
      className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(25_30_27/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(25_30_27/0.05)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]"
      />
      <div className="container-x relative">
        <Reveal>
          <Eyebrow>{eyebrow}</Eyebrow>
        </Reveal>
        <h1
          id="page-title"
          className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl"
        >
          <RevealWords text={title} delay={0.1} />
        </h1>
        <CurveMotif className="pointer-events-none absolute top-0 right-[4vw] hidden w-44 opacity-80 lg:block" />
        <Reveal delay={0.16}>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal/70">{description}</p>
        </Reveal>

        {links && (
          <Reveal delay={0.2}>
            <nav aria-label={linksLabel} className="mt-12 max-w-xl">
              <ul className="border-t border-charcoal/15">
                {links.map((l) => (
                  <li key={l.href} className="border-b border-charcoal/15">
                    <Link
                      href={l.href}
                      className="group flex items-center justify-between gap-6 py-4 font-serif text-2xl tracking-tight transition-colors duration-300 hover:text-forest"
                    >
                      <span className="transition-transform duration-500 ease-editorial group-hover:translate-x-1">
                        {l.label}
                      </span>
                      <ArrowUpRight className="size-4 shrink-0 text-charcoal/50" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </Reveal>
        )}

        {children ?? (
          <Reveal delay={0.24}>
            <NotListed />
            <div className="mt-14 flex max-w-xl items-start gap-4 border-l-2 border-crimson bg-sage/70 p-6">
              <Construction className="mt-0.5 size-5 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <p className="font-medium text-charcoal">This page is under development.</p>
                <p className="mt-1 text-sm text-charcoal/65">
                  Content for this section is being prepared and will be published soon.
                </p>
              </div>
            </div>
          </Reveal>
        )}

        <Reveal delay={0.3} className="mt-10">
          <ButtonLink href={back.href} variant="outline">
            {back.label}
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
