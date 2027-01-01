import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody, ImageCaption } from "@/components/announcements/article-body";
import { DocumentList } from "@/components/announcements/document-list";
import { LiveStatus, TakePart } from "@/components/events/event-status";
import { EventAlbums } from "@/components/gallery/event-albums";
import { RevealWords } from "@/components/motion/kinetic-text";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { CurveGlyph } from "@/components/ui/curve-glyph";
import { Eyebrow } from "@/components/ui/section-heading";
import { pageIntros } from "@/content/site";
import { getEvent, getEventAlbums, type EventPage as Shown } from "@/lib/cms/queries";
import { dhakaDay } from "@/lib/event-times";
import { absolute } from "@/lib/site-url";
import { center, jsonLd } from "@/lib/structured-data";
import { pageTags } from "@/lib/cms/share";

type Props = PageProps<"/events/[slug]">;

// Built on the first visit, then kept until something is published. The hourly refresh follows the event's dates.
export const generateStaticParams = () => [];
export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return { title: "Page not found", robots: { index: false } };
  const { description, image, title } = event.seo;
  return { title, description, ...(await pageTags(`/events/${event.slug}`, image)) };
}

/** For search engines. Nothing about registration, which ends by itself, and nothing while the date or the place is unknown. An event of a Summit is described by the Summit, which may have been cancelled. */
const structuredData = ({ date, language, seo, several, slug, span, summit, title, venue }: Shown) =>
  date && venue && !summit
    ? jsonLd({
        "@type": "Event",
        name: title,
        url: absolute(`/events/${slug}`),
        image: absolute(seo.image?.src),
        description: seo.description,
        startDate: date,
        endDate: several && span ? dhakaDay(span.ends - 1) : undefined,
        location: { "@type": "Place", name: venue },
        inLanguage: language,
        organizer: center,
      })
    : undefined;

export default async function EventPage({ params }: Props) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const albums = await getEventAlbums(event.id);
  const { builtAt, cover, language, span, summary, title } = event;
  const data = !event.preview && structuredData(event);
  const facts = [
    { label: event.several ? "Dates" : "Date", value: event.date ? <time dateTime={event.date}>{event.dateLabel}</time> : event.dateLabel },
    { label: "Time", value: event.timeLabel, note: /\d/.test(event.timeLabel ?? "") && "Dhaka time" },
    { label: "Venue", value: event.venue && <span lang={language}>{event.venue}</span> },
  ].filter((fact) => fact.value);

  return (
    <article
      aria-labelledby="page-title"
      className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32"
    >
      {data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />}
      <div className="container-x">
        <Reveal>
          <Eyebrow>
            <Link href="/events" className="transition-colors duration-300 hover:text-forest">
              {pageIntros.events.title}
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
            <p lang={language} className="mt-8 max-w-2xl text-lg leading-relaxed text-charcoal/70">
              {summary}
            </p>
          )}
          <p className="mt-8 flex flex-wrap items-center gap-4 text-sm">
            {event.draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
            {span && <LiveStatus builtAt={builtAt} span={span} />}
            <span className="font-medium text-forest">{event.category}</span>
          </p>
          <dl className="mt-6 grid max-w-4xl gap-x-12 gap-y-6 border-y border-charcoal/15 py-7 sm:grid-cols-3">
            {facts.map(({ label, note, value }) => (
              <div key={label}>
                <dt className="text-xs font-medium tracking-[0.18em] text-charcoal/65 uppercase">{label}</dt>
                <dd className="mt-2 font-serif text-xl leading-snug break-words">
                  {value}
                  {note && <span className="mt-1 block font-sans text-sm text-charcoal/65">{note}</span>}
                </dd>
              </div>
            ))}
          </dl>
          {event.summit && (
            <p className="mt-6 flex items-start gap-3 text-charcoal/75">
              <CurveGlyph className="mt-1 size-4 shrink-0 text-forest" />
              <span>
                Part of the{" "}
                <Link href={event.summit.href} className="font-medium text-forest underline decoration-forest/40 underline-offset-4 transition-colors duration-300 hover:decoration-forest">
                  {event.summit.title}
                </Link>
              </span>
            </p>
          )}
          {span && (
            <div className="mt-7">
              <TakePart
                builtAt={builtAt}
                closes={event.closes}
                deadlineLabel={event.deadlineLabel}
                onlineLink={event.onlineLink}
                registrationLink={event.registrationLink}
                span={span}
              />
            </div>
          )}
        </Reveal>

        {cover && (
          <figure className="mt-14" lang={language}>
            <ImageReveal className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-sage lg:aspect-[21/9]">
              <Image
                src={cover.src}
                alt={cover.alt}
                fill
                preload
                sizes="(min-width: 1440px) 84rem, 100vw"
                unoptimized={cover.unoptimized}
                className="object-cover"
              />
            </ImageReveal>
            <ImageCaption credit={cover.credit} />
          </figure>
        )}

        <div lang={language}>
          {event.body && (
            <Reveal delay={0.1} className="mt-14 max-w-[44rem]">
              <ArticleBody body={event.body} preview={event.preview} />
            </Reveal>
          )}
          <DocumentList documents={event.documents} />
        </div>
        <EventAlbums albums={albums} />

        <Reveal className="mt-14">
          <ButtonLink href="/events" variant="outline">
            Back to all events
          </ButtonLink>
        </Reveal>
      </div>
    </article>
  );
}
