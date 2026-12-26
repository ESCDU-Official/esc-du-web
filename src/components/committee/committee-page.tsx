import Link from "next/link";
import { CommitteeDirectory } from "@/components/committee/directory";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import type { SiteCommittee } from "@/lib/cms/queries";
import { languageOf } from "@/lib/committee";

/** A page of its own for one committee, optionally beside a list of the other sessions. */
export function CommitteePage({
  archive,
  aside,
  back,
  committee,
  eyebrow,
  children,
}: {
  /** A former committee, shown with the portraits of the Hall of Fame. */
  archive?: boolean;
  aside?: React.ReactNode;
  back: { label: string; href: string };
  committee: SiteCommittee;
  eyebrow: string;
  children?: React.ReactNode;
}) {
  const { draft, title } = committee;
  const language = languageOf(title);
  return (
    <article
      aria-labelledby="page-title"
      className="bg-atmosphere-light relative overflow-x-clip border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32"
    >
      <div className="container-x">
        <Reveal>
          <Eyebrow>
            <Link href={back.href} className="transition-colors duration-300 hover:text-forest">
              {eyebrow}
            </Link>
          </Eyebrow>
        </Reveal>
        <h1
          id="page-title"
          lang={language}
          className="mt-6 max-w-5xl font-serif text-5xl leading-[1.05] font-light tracking-[-0.03em] text-balance break-words tabular-nums sm:text-7xl lg:text-8xl"
        >
          {/* The word-by-word reveal clips Bangla vowel signs, so Bangla titles simply fade in. */}
          {language ? <Reveal delay={0.1}>{title}</Reveal> : <RevealWords text={title} delay={0.1} />}
        </h1>
        <Reveal delay={0.16}>
          <p className="mt-6 flex items-center gap-4 text-lg text-charcoal/70">
            Executive Committee
            {draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
          </p>
        </Reveal>

        <div className={aside ? "mt-14 grid gap-14 border-t border-charcoal/15 pt-10 lg:grid-cols-12 lg:gap-10" : "mt-14 border-t border-charcoal/15 pt-10"}>
          {aside && <div className="lg:col-span-2">{aside}</div>}
          <div className="min-w-0 lg:col-span-10">
            <CommitteeDirectory archive={archive} committee={committee} />
          </div>
        </div>
        {children}
        <Reveal className="mt-16">
          <ButtonLink href={back.href} variant="outline">
            {back.label}
          </ButtonLink>
        </Reveal>
      </div>
    </article>
  );
}
