import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PhotoGrid } from "@/components/gallery/photo-grid";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section-heading";
import { countPhotographs } from "@/content/albums";
import { pageIntros } from "@/content/site";
import { getAlbum, getAlbumNeighbours } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

type Props = PageProps<"/gallery/[slug]">;

// Built on the first visit, then kept until something is published.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const album = await getAlbum(slug);
  if (!album) return { title: "Page not found", robots: { index: false } };
  const { description, image, title } = album.seo;
  return {
    title,
    description: description ?? `${album.title}: ${countPhotographs(album.count)}${album.dateLabel ? `, ${album.dateLabel}` : ""}.`,
    ...(await pageTags(`/gallery/${slug}`, image)),
  };
}

export default async function AlbumPage({ params }: Props) {
  const album = await getAlbum((await params).slug);
  if (!album) notFound();
  const { newer, older } = await getAlbumNeighbours(album.id);
  const { dateLabel, event, language, photos, summary, title } = album;
  const neighbours = [
    { icon: ArrowLeft, label: "Newer album", other: newer },
    { icon: ArrowRight, label: "Older album", other: older },
  ];

  return (
    <article aria-labelledby="page-title" className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32">
      <div className="container-x">
        <Reveal>
          <Eyebrow>
            <Link href="/gallery" className="transition-colors duration-300 hover:text-forest">
              {pageIntros.gallery.title}
            </Link>
          </Eyebrow>
        </Reveal>
        <h1
          id="page-title"
          lang={language}
          className="mt-6 max-w-5xl font-serif text-[length:min(2.25rem,11.25vw)] leading-[1.08] font-light tracking-[-0.025em] text-balance break-words sm:text-6xl lg:text-7xl"
        >
          {/* The word-by-word reveal clips Bangla vowel signs, so Bangla titles simply fade in. */}
          {language === "bn" ? <Reveal delay={0.1}>{title}</Reveal> : <RevealWords text={title} delay={0.1} />}
        </h1>
        <Reveal delay={0.16}>
          {summary && (
            <p lang={language} className="mt-8 max-w-2xl text-lg leading-relaxed break-words whitespace-pre-line text-charcoal/70">
              {summary}
            </p>
          )}
          <p className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-charcoal/65">
            {album.draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
            {dateLabel && <span className="font-medium text-forest">{dateLabel}</span>}
            <span>{countPhotographs(photos.length)}</span>
          </p>
          {event && (
            <p className="mt-3 text-sm text-charcoal/65">
              From the event{" "}
              <Link
                href={event.href}
                lang={event.language}
                className="font-medium break-words text-forest underline decoration-forest/30 underline-offset-4 transition-colors duration-300 hover:decoration-forest"
              >
                {event.title}
              </Link>
            </p>
          )}
        </Reveal>

        <div className="mt-14 sm:mt-16">
          {photos.length ? (
            <PhotoGrid photos={photos} title={title} />
          ) : (
            <p className="max-w-xl border-l-2 border-crimson pl-5 leading-relaxed text-charcoal/70">This album has no photographs yet.</p>
          )}
        </div>

        {(newer || older) && (
          <nav aria-label="Neighbouring albums" className="mt-20 grid grid-cols-2 gap-6 border-y border-charcoal/15 py-8">
            {neighbours.map(({ icon: Icon, label, other }, i) =>
              other ? (
                <Link key={label} href={other.href} className={`group min-w-0 ${i ? "col-start-2 text-right" : ""}`}>
                  <span className={`flex items-center gap-2 text-sm text-charcoal/65 ${i ? "flex-row-reverse" : ""}`}>
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {label}
                  </span>
                  <span
                    lang={other.language}
                    className="mt-2 block font-serif text-2xl leading-snug tracking-tight break-words transition-colors duration-300 group-hover:text-forest sm:text-3xl"
                  >
                    {other.title}
                  </span>
                  {other.dateLabel && <span className="mt-1 block text-sm text-charcoal/70">{other.dateLabel}</span>}
                </Link>
              ) : null,
            )}
          </nav>
        )}

        <Reveal className="mt-14">
          <ButtonLink href="/gallery" variant="outline">
            Back to the Gallery
          </ButtonLink>
        </Reveal>
      </div>
    </article>
  );
}
