import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { mainLanguageOf, Mixed, Prose } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { ArticleBody } from "@/components/announcements/article-body";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import { pageIntros } from "@/content/site";
import { getFairworkPledge } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const intro = pageIntros.fairworkPledge;

export async function generateMetadata(): Promise<Metadata> {
  const pledge = await getFairworkPledge();
  return { title: pledge?.seo.title ?? intro.title, description: pledge?.seo.description ?? intro.description, ...(await pageTags("/fairwork-pledge", pledge?.seo.image)) };
}

export default async function FairworkPledgePage() {
  const page = await getFairworkPledge();
  if (!page) return <PagePlaceholder {...intro} />;
  const { background, confirmedOn, introduction, link, logo, pledge, pledgedOn, preview } = page;
  const facts = [
    { label: "Joined", value: pledgedOn },
    // A pledge of the past is never shown as if it were known to hold today.
    { label: "Participation", value: confirmedOn ? `Confirmed on ${confirmedOn}` : "A record of the pledge as it was made" },
  ].filter((fact) => fact.value);

  return (
    <article
      aria-labelledby="page-title"
      className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32"
    >
      <div className="container-x">
        <Reveal>
          <Eyebrow>
            <Link href="/about" className="transition-colors duration-300 hover:text-forest">
              {intro.eyebrow}
            </Link>
          </Eyebrow>
        </Reveal>
        <h1
          id="page-title"
          className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl"
        >
          <RevealWords text={intro.title} delay={0.1} />
        </h1>

        <div className={`mt-12 grid gap-x-16 gap-y-14 ${logo || link ? "lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]" : ""}`}>
          <div className="min-w-0 max-w-[44rem]">
            <Reveal delay={0.16}>
              {introduction && (
                <p lang={mainLanguageOf(introduction)} className="text-lg leading-relaxed break-words text-charcoal/75">
                  <Mixed text={introduction} />
                </p>
              )}
              <dl className="mt-10 grid gap-x-12 gap-y-6 border-y border-charcoal/15 py-6 sm:grid-cols-2">
                {facts.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs font-medium tracking-[0.18em] text-charcoal/65 uppercase">{label}</dt>
                    <dd className="mt-2 font-serif text-xl leading-snug break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
            {pledge && (
              <Reveal as="div" className="mt-14">
                <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">The pledge</h2>
                <Prose serif text={pledge} className="mt-6 border-l-2 border-crimson pl-6 text-xl leading-relaxed text-forest-deep sm:pl-8 sm:text-2xl sm:leading-relaxed" />
              </Reveal>
            )}
            {background && (
              <Reveal className="mt-14">
                <h2 className="mb-6 font-serif text-3xl tracking-tight sm:text-4xl">Background</h2>
                <ArticleBody body={background} preview={preview} />
              </Reveal>
            )}
          </div>

          {(logo || link) && (
            <Reveal className="max-w-sm lg:w-full lg:justify-self-end">
              {logo && (
                <div className="rounded-2xl bg-white p-8 ring-1 ring-charcoal/10">
                  <Image
                    src={logo.src}
                    alt={logo.alt}
                    width={logo.width}
                    height={logo.height}
                    unoptimized={logo.unoptimized}
                    sizes="20rem"
                    style={{ width: widthWithin(logo, "12rem") }}
                    className="mx-auto h-auto"
                  />
                </div>
              )}
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Fairwork’s own website (opens in a new tab)"
                  className={`group flex items-center justify-between gap-6 border-b border-charcoal/15 py-5 font-serif text-xl tracking-tight transition-colors duration-300 hover:text-forest ${logo ? "mt-4" : "border-t"}`}
                >
                  Fairwork’s own website
                  <ArrowUpRight
                    className="size-4 shrink-0 text-charcoal/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              )}
            </Reveal>
          )}
        </div>

        <Reveal className="mt-16">
          <ButtonLink href="/about" variant="outline">
            About the Center
          </ButtonLink>
        </Reveal>
      </div>
    </article>
  );
}
