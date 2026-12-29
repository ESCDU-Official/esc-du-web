import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { widthWithin } from "@/components/about/section";
import { Prose } from "@/components/about/prose";
import { isStopped } from "@/content/summits";
import type { SummitPage } from "@/lib/cms/queries";
import { JoinOnline, LiveRegistration, LiveStatus } from "./live";
import { Words } from "./parts";

/** The rising curve of the ESCDU mark. It climbs from the line that carries the facts, and bends a little differently for each edition. */
function Curve({ number }: { number: number }) {
  const bend = ((number - 1) % 6) * 2.5;
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="summit-curve">
      <path d={`M0 100 C ${52 + bend} 100, ${78 + bend} 86, 100 ${6 + bend}`} />
    </svg>
  );
}

/** The tallest a picture stands. A poster must not push the facts off the first screen. */
const HEIGHT = "26rem";
const number = /^(\d+)(\w\w) (.+)$/;

/** What an edition is, when and where it was or will be, and how to take part. */
export function Opening({ summit }: { summit: SummitPage }) {
  const { builtAt, cover, dateLabel, dates, format, notice, onlineLink, phase, poster, registration, theme, title, venues, year } = summit;
  const [, digits, ending, name = title] = number.exec(title) ?? [];
  const stopped = isStopped(phase);
  const clock = { builtAt, dates };
  // Without a photograph of its own, an edition is introduced by its poster.
  const picture = cover ?? poster;
  const tall = picture && picture.height > picture.width;
  const alone = picture && !picture.credit;
  const facts = [
    { label: stopped ? "Announced for" : "Dates", value: dates.datesToBeAnnounced && !stopped ? "To be announced" : dateLabel && <Words text={dateLabel} /> },
    {
      label: venues.length > 1 ? "Venues" : "Venue",
      value: venues.length > 0 && (
        <>
          {venues.slice(0, 2).map((venue, i) => (
            <Words key={i} text={venue.name} className="block" />
          ))}
          {venues.length > 2 && (
            <a href="#venues" className="mt-1 inline-block py-1 font-sans text-sm underline decoration-ivory/50 underline-offset-4 hover:decoration-ivory">
              All {venues.length} venues
            </a>
          )}
        </>
      ),
    },
    { label: "Format", value: format },
  ].filter(({ value }) => value);

  return (
    <header className={`summit-opening summit-dark relative isolate overflow-hidden text-ivory ${stopped ? "summit-stopped" : "bg-atmosphere-dark"}`}>
      <div className={`container-x relative pt-28 sm:pt-32 lg:pt-36 ${alone ? "lg:pb-10" : "pb-10"}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3 sm:gap-x-8">
          <Link href="/summits" className="inline-flex items-center gap-2.5 py-1.5 text-sm font-medium text-ivory/85 transition-colors duration-300 hover:text-ivory">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Bangladesh Economics Summit
          </Link>
          <p className="flex items-center gap-3">
            {summit.draft && <span className="rounded-full bg-ivory px-4 py-1.5 text-sm font-medium text-charcoal">Draft</span>}
            <LiveStatus {...clock} />
          </p>
        </div>

        <div className={`summit-stage ${picture ? (tall ? "summit-stage-tall" : "summit-stage-wide") : ""}`}>
          <Curve number={summit.number ?? 1} />
          <div className={`summit-words ${digits && digits.length > 1 ? "summit-long" : ""}`}>
            <h1 id="page-title" className={digits ? "summit-title" : "font-serif text-5xl font-light sm:text-7xl"}>
              {digits && (
                <span className="summit-number">
                  <span className="summit-rise">
                    {digits}
                    <sup>{ending}</sup>
                  </span>
                </span>
              )}{" "}
              <span className="summit-name">
                {name.split(" ").map((word, i) => (
                  <Fragment key={i}>
                    <span className="summit-rise" style={{ animationDelay: `${0.12 + i * 0.07}s` }}>
                      {word}
                    </span>{" "}
                  </Fragment>
                ))}
                {year && (
                  <span className="summit-rise summit-year" style={{ animationDelay: "0.4s" }}>
                    {year}
                  </span>
                )}
              </span>
            </h1>
            {theme && <Words as="p" text={theme} className="summit-appear mt-6 max-w-3xl font-serif text-[clamp(1.6rem,2.7vw,2.5rem)] leading-[1.2] font-light tracking-[-0.015em] text-balance break-words text-mint italic sm:mt-9 [&:lang(bn)]:not-italic" />}
          </div>
          <div className="summit-below">
            {notice && (
              <div role="note" className="mt-7 max-w-3xl border-l-2 border-crimson pl-6 sm:mt-10">
                {stopped && <p className="font-serif text-2xl leading-snug sm:text-3xl">This Summit has been {phase}.</p>}
                <Prose text={notice} className={stopped ? "mt-3 text-ivory/85" : "text-lg leading-relaxed text-ivory/90"} />
              </div>
            )}
            {(facts.length > 0 || registration.state !== "none" || onlineLink) && (
              <div className="summit-appear mt-7 flex flex-wrap items-end justify-between gap-x-14 gap-y-7 sm:mt-9 sm:gap-y-8">
                {facts.length > 0 && (
                  <dl className="summit-facts">
                    {facts.map(({ label, value }) => (
                      <div key={label} className="max-w-md min-w-0">
                        <dt className="text-sm text-ivory/80">{label}</dt>
                        <dd className="font-serif text-xl leading-snug break-words sm:text-2xl">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-4 empty:hidden">
                  <LiveRegistration {...clock} label="Register for the Summit" on="dark" registration={registration} />
                  {onlineLink && <JoinOnline {...clock} href={onlineLink} on="dark" />}
                </div>
              </div>
            )}
          </div>
          {picture && (
            <figure className="summit-picture" style={{ maxWidth: widthWithin(picture, HEIGHT) }}>
              <Image
                src={picture.src}
                alt={picture.alt}
                width={picture.width}
                height={picture.height}
                preload
                unoptimized={picture.unoptimized}
                sizes={`(min-width: 1280px) 33rem, (min-width: 1024px) 27rem, ${widthWithin(picture, HEIGHT).replace("100%", "92vw")}`}
                className="h-auto w-full bg-forest"
              />
            </figure>
          )}
          {picture?.credit && <p className="summit-credit text-sm text-ivory/80 lg:text-right">Image: {picture.credit}</p>}
        </div>
      </div>
    </header>
  );
}
