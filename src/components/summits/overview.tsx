import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Prose } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { ImageCaption } from "@/components/announcements/article-body";
import { ButtonLink } from "@/components/ui/button";
import { featuredMoments, featuredOf, isStopped } from "@/content/summits";
import { pageIntros } from "@/content/site";
import { banglaFonts } from "@/lib/bangla-fonts";
import type { SummitEntry, SummitSeries } from "@/lib/cms/queries";
import { plot } from "./curve";
import { JoinOnline, LiveRegistration, LiveStatus } from "./live";
import { Archive } from "./overview-archive";
import { Featured, Standing, WhileOngoing, type Shown } from "./overview-featured";
import { Plot } from "./overview-plot";
import { announcedDates, Part, Words } from "./parts";
import "./summit.css";
import "./overview.css";

const nameOf = ({ title, year }: SummitEntry) => `${title}, ${year}`;
const goTo = "font-medium underline decoration-1 underline-offset-4";

/** When and where, in one line. */
function Facts({ className, edition: { dateLabel, format, phase, venues } }: { className: string; edition: SummitEntry }) {
  const facts = [announcedDates(dateLabel, phase), venues[0]?.name, venues.length > 1 && `${venues.length} venues`, format].filter((fact) => typeof fact === "string");
  if (!facts.length) return null;
  return (
    <ul className={`flex flex-wrap gap-x-8 gap-y-1.5 ${className}`}>
      {facts.map((fact, i) => (
        <li key={i} className="min-w-0 break-words">
          <Words text={fact} />
        </li>
      ))}
    </ul>
  );
}

function Picture({ className = "", picture, sizes, tallest }: { className?: string; picture: NonNullable<SummitEntry["picture"]>; sizes: string; tallest: string }) {
  return (
    <figure className={className} style={{ width: widthWithin(picture, tallest) }}>
      <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} unoptimized={picture.unoptimized} sizes={sizes} className="h-auto w-full bg-forest" />
      {picture.credit && <figcaption className="mt-3 text-sm opacity-80">Image: {picture.credit}</figcaption>}
    </figure>
  );
}

/** The edition that leads the page, on the green that its own page opens with. The theme speaks first. */
function Lead({ builtAt, edition }: { builtAt: number; edition: SummitEntry }) {
  const { dates, href, notice, onlineLink, phase, picture, registration, summary, theme } = edition;
  const clock = { builtAt, dates };
  const stopped = isStopped(phase);
  return (
    <article className={`grid items-center gap-x-16 gap-y-10 ${picture ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <LiveStatus {...clock} />
          <h2 className={theme ? "text-lg text-ivory/90" : "font-serif text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.05] font-light tracking-[-0.025em]"}>{nameOf(edition)}</h2>
        </div>
        {theme && <Words as="p" serif text={theme} className="mt-7 font-serif text-[clamp(2rem,4.4vw,4.25rem)] leading-[1.08] font-light tracking-[-0.025em] text-balance break-words text-mint italic [&:lang(bn)]:not-italic" />}
        <Facts edition={edition} className="mt-7 text-lg text-ivory" />
        {stopped && notice ? <Prose text={notice} className="mt-7 max-w-2xl border-l-2 border-crimson pl-6 text-ivory/90" /> : summary && <Prose text={summary} className="mt-7 max-w-2xl text-ivory/85" />}
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-5">
          <LiveRegistration {...clock} label="Register for the Summit" on="dark" registration={registration} />
          {onlineLink && (
            <WhileOngoing {...clock}>
              <JoinOnline {...clock} href={onlineLink} on="dark" />
            </WhileOngoing>
          )}
          <Link href={href!} className={`${goTo} inline-flex items-center gap-2 py-2 decoration-ivory/50 hover:decoration-ivory`}>
            {stopped ? "Read more about it" : phase === "past" ? "Look back at this Summit" : "Everything about this Summit"}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      {picture && <Picture picture={picture} tallest="34rem" sizes="(min-width: 1440px) 34rem, (min-width: 1024px) 38vw, 92vw" className="lg:justify-self-end" />}
    </article>
  );
}

/** The last Summit that took place, while another one leads the page. */
function Latest({ edition }: { edition: SummitEntry }) {
  const { href, picture, summary, theme } = edition;
  return (
    <section aria-label="The latest Summit" className="container-x pt-20 sm:pt-28">
      <article className={`grid items-end gap-x-16 gap-y-8 ${picture ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}`}>
        {picture && <Picture picture={picture} tallest="30rem" sizes="(min-width: 1440px) 44rem, (min-width: 1024px) 50vw, 92vw" />}
        <div className="min-w-0">
          <p className="text-sm text-charcoal/75">Most recently</p>
          <h2 className={theme ? "mt-2 font-medium" : "mt-2 font-serif text-4xl leading-tight font-light tracking-[-0.02em] sm:text-5xl"}>{nameOf(edition)}</h2>
          {theme && <Words as="p" serif text={theme} className="mt-3 max-w-3xl font-serif text-[clamp(1.75rem,3.2vw,3rem)] leading-[1.12] font-light tracking-[-0.02em] text-balance break-words" />}
          <Facts edition={edition} className="mt-5 text-charcoal/75" />
          {summary && <Prose text={summary} className="mt-5 max-w-2xl text-charcoal/80" />}
          <p className="mt-7">
            <ButtonLink href={href!} variant="outline">
              Look back at this Summit
            </ButtonLink>
          </p>
        </div>
      </article>
    </section>
  );
}

function Also({ builtAt, edition }: { builtAt: number; edition: SummitEntry }) {
  const when = announcedDates(edition.dateLabel, edition.phase);
  return (
    <Link href={edition.href!} className="group grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-baseline">
      <span className="min-w-0">
        <span className="summit-underline font-serif text-xl sm:text-2xl">{nameOf(edition)}</span>
        {edition.theme && <Words text={edition.theme} className="mt-1 block text-sm break-words text-ivory/80" />}
      </span>
      <span className="text-ivory/85">{when && <Words text={when} />}</span>
      <span className="text-sm font-medium">
        <Standing builtAt={builtAt} dates={edition.dates} />
      </span>
    </Link>
  );
}

/** What can lead the page now or at a later moment, when an open page changes by itself. */
function featured(editions: SummitEntry[], builtAt: number) {
  const shown: Shown = { also: {}, latest: {}, lead: {} };
  const elsewhere = new Set<string>();
  const moments = featuredMoments(editions).filter((moment) => moment > builtAt);
  for (const now of [builtAt, ...moments]) {
    const { also, latest, lead } = featuredOf(editions, now);
    for (const edition of also) shown.also[edition.id] ??= <Also builtAt={builtAt} edition={edition} />;
    const first = lead ?? latest;
    if (first) shown.lead[first.id] ??= <Lead builtAt={builtAt} edition={first} />;
    if (lead && latest) shown.latest[latest.id] ??= <Latest edition={latest} />;
    if (now === builtAt) for (const edition of [lead, latest]) if (edition) elsewhere.add(edition.id);
  }
  return { elsewhere, shown };
}

/*
 * The page about the Bangladesh Economics Summit as a series, for visitors and
 * for the preview of its texts. It opens on paper, because the green belongs to
 * the editions. A part is only there when it has something to show.
 */
export function SummitOverview({ builtAt, editions, series }: { builtAt: number; editions: SummitEntry[]; series: SummitSeries | null }) {
  const listed = editions.filter((edition): edition is SummitEntry & { year: number } => Boolean(edition.year && edition.href));
  const points = plot(listed.map(({ year }) => year).reverse()).reverse();
  const placed = listed.map((edition, i) => ({ ...edition, point: points[i] }));
  // What a note says is on its page. Only an edition of the CMS can lead.
  const real = listed.filter(({ note }) => !note);
  const { elsewhere, shown } = featured(real, builtAt);
  const { about, milestones = [], photo, photoCaption } = series ?? {};
  return (
    <article data-summits aria-labelledby="page-title" className={`summit ${banglaFonts}`}>
      <header className="ov-opening relative isolate overflow-hidden bg-atmosphere-light">
        <div className="container-x relative pt-32 sm:pt-36 lg:pt-40">
          <div className="ov-stage">
            <div className="ov-words">
              <h1 id="page-title" className="ov-title">
                {["Bangladesh", "Economics", "Summit"].map((word, i) => (
                  <span key={word} className="ov-word">
                    <span className="summit-rise" style={{ animationDelay: `${i * 0.09}s` }}>
                      {word}
                    </span>{" "}
                  </span>
                ))}
              </h1>
              <Prose text={series?.lead || pageIntros.summits.description} className="mt-7 max-w-xl text-lg leading-relaxed text-pretty text-charcoal/80 sm:mt-9 lg:max-w-[min(36rem,52%)]" />
            </div>
            {placed.length > 0 && (
              <Plot
                builtAt={builtAt}
                editions={placed.toReversed().map(({ dateLabel, dates, href, phase, point, theme, title, year }) => ({
                  ...point,
                  dates,
                  href: href!,
                  year,
                  said: (
                    <>
                      <span className="font-medium">{title}</span>
                      {theme && <Words serif text={theme} className="ov-theme font-serif" />}
                      {dateLabel && <Words text={announcedDates(dateLabel, phase)!} />}
                    </>
                  ),
                }))}
              />
            )}
          </div>
        </div>
      </header>

      {real.length > 0 && <Featured builtAt={builtAt} editions={real.map(({ dates, id }) => ({ dates, id }))} shown={shown} />}

      {(about || photo) && (
        <section id="about" data-ground="ivory" aria-label="About the Summit" className="summit-part py-20 sm:py-28">
          <div className="container-x">
            {photo && (
              <figure>
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  unoptimized={photo.unoptimized}
                  sizes="(min-width: 1440px) 83rem, 92vw"
                  style={{ width: widthWithin(photo, "44rem") }}
                  className="h-auto bg-sage"
                />
                <ImageCaption caption={photoCaption} credit={photo.credit} className="text-charcoal/75" />
              </figure>
            )}
            {about && (
              <div className={`grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] ${photo ? "mt-14 sm:mt-20" : ""}`}>
                <h2 className="font-serif text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.02] font-light tracking-[-0.03em] text-balance">About the Summit</h2>
                <Prose text={about} className="max-w-[44rem] text-lg leading-relaxed text-charcoal/85" />
              </div>
            )}
          </div>
        </section>
      )}

      {placed.length > 0 && <Archive builtAt={builtAt} editions={placed} elsewhere={elsewhere} />}

      {milestones.length > 0 && (
        <Part id="milestones" ground="sage" title="Milestones">
          <ol className="ov-milestones">
            {milestones.map(({ description, title, year }, i) => (
              <li key={i}>
                {year && <p className="font-serif text-4xl leading-none font-light tracking-[-0.03em] text-forest">{year}</p>}
                <Words as="h3" text={title} className="mt-3 text-lg leading-snug font-medium break-words first:mt-0" />
                {description && <Prose text={description} className="mt-2 text-charcoal/80" />}
              </li>
            ))}
          </ol>
        </Part>
      )}
    </article>
  );
}
