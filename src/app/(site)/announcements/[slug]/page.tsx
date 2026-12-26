import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { ArticleBody, ImageCaption } from "@/components/announcements/article-body";
import { AnnouncementMeta } from "@/components/announcements/meta";
import { RevealWords } from "@/components/motion/kinetic-text";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import { getAnnouncement, getAnnouncements } from "@/lib/cms/queries";
import { shareImages } from "@/lib/cms/share";

type Props = PageProps<"/announcements/[slug]">;

// Each page is built on its first visit, then kept until content is published again.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const announcement = await getAnnouncement((await params).slug);
  if (!announcement) return { title: "Page not found", robots: { index: false } };
  const { description, image, title } = announcement.seo;
  return { title, description, ...shareImages(image) };
}

export default async function AnnouncementDetailPage({ params }: Props) {
  const announcement = await getAnnouncement((await params).slug);
  if (!announcement) notFound();
  const { action, closed, documents, image, language, summary, title } = announcement;
  const more = (await getAnnouncements()).filter((a) => a.id !== announcement.id).slice(0, 3);

  return (
    <>
      <article
        lang={language}
        aria-labelledby="page-title"
        className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32"
      >
        <div className="container-x">
          <Reveal>
            <div lang="en">
              <Eyebrow>
                <Link href="/announcements" className="transition-colors duration-300 hover:text-forest">
                  Announcements
                </Link>
              </Eyebrow>
            </div>
          </Reveal>
          <h1
            id="page-title"
            className="mt-6 max-w-5xl font-serif text-4xl leading-[1.08] font-light tracking-[-0.025em] text-balance break-words sm:text-6xl lg:text-7xl"
          >
            {/* The word-by-word reveal clips Bangla vowel signs, so Bangla titles simply fade in. */}
            {language === "bn" ? <Reveal delay={0.1}>{title}</Reveal> : <RevealWords text={title} delay={0.1} />}
          </h1>
          <Reveal delay={0.16}>
            {summary && <p className="mt-8 max-w-2xl text-lg leading-relaxed text-charcoal/70">{summary}</p>}
            <div className="mt-8 max-w-2xl border-t border-charcoal/15 pt-6">
              <AnnouncementMeta announcement={announcement} />
            </div>
          </Reveal>

          {image && (
            <figure className="mt-14">
              <ImageReveal className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-sage lg:aspect-[21/9]">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  preload
                  sizes="(min-width: 1440px) 84rem, 100vw"
                  unoptimized={image.unoptimized}
                  className="object-cover"
                />
              </ImageReveal>
              <ImageCaption credit={image.credit} />
            </figure>
          )}

          <Reveal delay={0.1} className="mt-14 max-w-[44rem]">
            <ArticleBody body={announcement.body} preview={announcement.preview} />
          </Reveal>

          {documents.length > 0 && (
            <Reveal className="mt-14 max-w-[44rem]">
              <h2 lang="en" className="font-serif text-2xl tracking-tight">
                Documents
              </h2>
              <ul className="mt-4 border-t border-charcoal/15">
                {documents.map((doc) => (
                  <li key={doc.href} className="border-b border-charcoal/15">
                    {/* A plain link: the address redirects to private storage. */}
                    <a href={doc.href} target="_blank" rel="noopener" className="flex items-baseline justify-between gap-4 py-4 hover:text-forest">
                      <span>{doc.title}</span>
                      <span className="shrink-0 text-sm text-charcoal/60">{["PDF", doc.size].filter(Boolean).join(", ")}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          <Reveal className="mt-14 flex flex-wrap items-center gap-4">
            {action && !closed && <ButtonLink href={action.url}>{action.label}</ButtonLink>}
            <span lang="en">
              <ButtonLink href="/announcements" variant="outline">
                All announcements
              </ButtonLink>
            </span>
          </Reveal>
        </div>
      </article>

      {more.length > 0 && (
        <section aria-labelledby="more-title" className="bg-sage/60 py-20 sm:py-24">
          <div className="container-x">
            <h2 id="more-title" className="font-serif text-3xl tracking-tight sm:text-4xl">
              More announcements
            </h2>
            <ul className="mt-10 grid gap-x-12 border-t border-charcoal/15 lg:grid-cols-3">
              {more.map((a) => (
                <li key={a.id} lang={a.language} className="group relative border-b border-charcoal/15 py-7">
                  <AnnouncementMeta announcement={a} />
                  <h3 className="mt-3 flex items-start justify-between gap-4 font-serif text-2xl leading-snug tracking-tight">
                    <Link
                      href={`/announcements/${a.slug}`}
                      className="transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest"
                    >
                      {a.title}
                    </Link>
                    <ArrowUpRight className="mt-1.5 size-4 shrink-0 text-charcoal/50" aria-hidden="true" />
                  </h3>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
