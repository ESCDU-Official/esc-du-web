"use client";

import Link from "next/link";
import { useReducer, useSyncExternalStore } from "react";
import { ArrowUpRight, CalendarDays, Clock, MapPin } from "lucide-react";
import { motion } from "motion/react";
import { EventImage } from "@/components/events/event-image";
import { StatusPill } from "@/components/events/event-status";
import { EASE, ImageReveal, Reveal } from "@/components/motion/reveal";
import { Signal } from "@/components/ui/signal";
import type { EventSummary } from "@/lib/cms/queries";
import { dateParts, statusAt, statusLabel, type EventStatus } from "@/lib/event-times";
import { useNow } from "@/lib/use-now";

const PAGE = 12;

type Listed = EventSummary & { status: EventStatus; open?: boolean };

/**
 * The chosen category and length of the archive, kept in the page's address so
 * that Back returns to the same list. The page itself stays static: the browser
 * reads the address, and the server always renders the full list.
 */
function useListAddress() {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const search = useSyncExternalStore(
    (notify) => {
      window.addEventListener("popstate", notify);
      return () => window.removeEventListener("popstate", notify);
    },
    () => window.location.search,
    () => "",
  );
  const address = new URLSearchParams(search);
  return {
    category: address.get("category"),
    shown: Math.max(PAGE, Number(address.get("show")) || 0),
    go(category: string | null, shown = PAGE) {
      const next = new URLSearchParams();
      if (category) next.set("category", category);
      if (shown > PAGE) next.set("show", String(shown));
      window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
      refresh();
    },
  };
}

function Meta({ event }: { event: Listed }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-charcoal/65">
      {event.draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
      {event.status !== "past" && <StatusPill status={event.status} label={statusLabel(event.status, event.span)} />}
      <span className="font-medium text-forest">{event.category}</span>
      {event.open !== undefined && (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${event.open ? "bg-crimson" : "bg-charcoal/40"}`} />
          {event.open ? "Registration open" : "Registration closed"}
        </span>
      )}
    </p>
  );
}

function Facts({ event, date }: { event: Listed; date?: boolean }) {
  const facts = [
    { icon: CalendarDays, text: date || event.several ? event.dateLabel : undefined },
    { icon: Clock, text: event.timeLabel },
    { icon: MapPin, text: event.venue, language: event.language },
  ];
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal/65">
      {facts.map(
        ({ icon: Icon, language, text }) =>
          text && (
            <li key={text} className="flex items-center gap-2">
              <Icon className="size-4 shrink-0 text-forest/70" aria-hidden="true" />
              <span lang={language}>{text}</span>
            </li>
          ),
      )}
    </ul>
  );
}

const titleLink = "transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest";

/** The next event, across the whole width. */
function LeadEvent({ event }: { event: Listed }) {
  return (
    <article className="signal-host group relative grid items-center gap-8 border-t border-charcoal/15 pt-10 lg:grid-cols-12 lg:gap-14">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-sage lg:col-span-7">
        <ImageReveal className="absolute inset-0 overflow-hidden">
          <EventImage
            image={event.image}
            sizes="(min-width: 1024px) 56vw, 100vw"
            className="transition-transform duration-[1.2s] ease-editorial group-hover:scale-[1.04]"
          />
        </ImageReveal>
      </div>
      <div className="lg:col-span-5">
        <Meta event={event} />
        <h3 lang={event.language} className="mt-5 font-serif text-3xl leading-tight tracking-tight text-balance break-words sm:text-4xl">
          <Link href={`/events/${event.slug}`} className={titleLink}>
            {event.title}
          </Link>
        </h3>
        <div className="mt-5">
          <Facts event={event} date />
        </div>
        {event.summary && (
          <p lang={event.language} className="mt-5 leading-relaxed text-charcoal/70">
            {event.summary}
          </p>
        )}
        <div aria-hidden="true" className="mt-7 flex items-center gap-4 text-sm font-medium text-forest">
          <span className="flex items-center gap-2">
            View event
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
          <Signal className="h-5 w-16 text-forest/60" />
        </div>
      </div>
    </article>
  );
}

/** One line of the calendar: the day, the event, and its image. */
function EventRow({ event, small }: { event: Listed; small?: boolean }) {
  const date = event.date ? dateParts(event.date) : undefined;
  const past = event.status === "past";
  return (
    <li className="group relative border-b border-charcoal/15">
      <div className={`grid grid-cols-[3.5rem_1fr] gap-x-5 sm:gap-x-8 ${small ? "py-6 sm:grid-cols-[3.5rem_1fr_7rem]" : "py-8 sm:grid-cols-[5rem_1fr_13rem]"}`}>
        {date ? (
          <time dateTime={event.date} className="leading-none">
            <span className={`block font-serif tabular-nums ${small ? "text-3xl text-charcoal/75" : "text-4xl text-forest sm:text-5xl"}`}>{date.day}</span>
            <span className="mt-2 block text-[0.65rem] font-medium tracking-[0.18em] text-charcoal/65 uppercase">
              {date.month}
              {!small && ` ${date.year}`}
            </span>
          </time>
        ) : (
          <span className="text-sm text-charcoal/65">No date yet</span>
        )}
        <div className="min-w-0">
          <Meta event={event} />
          <h3
            lang={event.language}
            className={`mt-2.5 max-w-3xl font-serif leading-snug tracking-tight break-words ${small ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`}
          >
            <Link href={`/events/${event.slug}`} className={titleLink}>
              {event.title}
            </Link>
          </h3>
          {!past && event.summary && (
            <p lang={event.language} className="mt-3 max-w-2xl leading-relaxed text-charcoal/70">
              {event.summary}
            </p>
          )}
          <div className="mt-3 empty:hidden">
            <Facts event={past ? { ...event, timeLabel: undefined } : event} />
          </div>
        </div>
        <div
          className={`relative col-start-2 mt-5 self-start overflow-hidden rounded-xl bg-sage sm:col-start-3 sm:mt-0 ${small ? "aspect-[4/3]" : "aspect-[16/10]"} ${small || !event.image ? "hidden sm:block" : ""}`}
        >
          <EventImage
            image={event.image}
            sizes={small ? "7rem" : "(min-width: 640px) 13rem, 80vw"}
            className={`transition-[transform,filter] duration-700 ease-editorial group-hover:scale-[1.05] ${past ? "grayscale group-hover:grayscale-0" : ""}`}
          />
        </div>
      </div>
    </li>
  );
}

export function EventList({ builtAt, events }: { builtAt: number; events: EventSummary[] }) {
  const { category, go, shown } = useListAddress();
  const now = useNow(
    events.flatMap(({ closes, span }) => (span && span.ends > builtAt ? [span.starts, span.ends, ...(closes ? [closes] : [])] : [])),
    builtAt,
  );
  const all = events.map((event): Listed => {
    const over = event.span && event.span.ends <= builtAt;
    const status = over ? "past" : event.span ? statusAt(now, event.span) : "upcoming";
    return { ...event, status, open: event.closes && status !== "past" ? now < event.closes : undefined };
  });

  const categories = [...new Set(all.map((event) => event.category))].sort((a, b) => a.localeCompare(b));
  // An unknown category in the address shows everything.
  const filter = categories.find((name) => name.toLowerCase() === category) ?? null;
  const matching = all.filter((event) => !filter || event.category === filter);
  // The list arrives newest first; what is ahead reads better with the nearest first.
  const [lead, ...ahead] = matching.filter((event) => event.status !== "past").reverse();
  const past = matching.filter((event) => event.status === "past");

  const years = new Map<string, Listed[]>();
  for (const event of past.slice(0, shown)) {
    const { year } = dateParts(event.date!);
    years.set(year, [...(years.get(year) ?? []), event]);
  }

  return (
    <div className="mt-14">
      {/* With a single category there is nothing to filter. */}
      {categories.length > 1 && (
        <Reveal delay={0.2}>
          <div role="group" aria-label="Filter events by category" className="mb-14 inline-flex flex-wrap rounded-3xl bg-sage p-1 ring-1 ring-charcoal/10">
            {[null, ...categories].map((name) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={filter === name}
                onClick={() => go(name && name.toLowerCase())}
                className={`relative rounded-full px-4 py-2 text-sm transition-colors duration-300 ${filter === name ? "text-ivory" : "text-charcoal/70 hover:text-charcoal"}`}
              >
                {filter === name && (
                  <motion.span
                    layoutId="event-category"
                    className="absolute inset-0 rounded-full bg-forest"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className="relative">{name ?? "All"}</span>
              </button>
            ))}
          </div>
        </Reveal>
      )}

      <motion.div
        key={filter}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE, delay: filter ? 0 : 0.2 }}
      >
        <section aria-labelledby="upcoming-events">
          <h2 id="upcoming-events" className="font-serif text-3xl tracking-tight sm:text-4xl">
            Upcoming events
          </h2>
          {lead ? (
            <div className="mt-8">
              <LeadEvent event={lead} />
              {ahead.length > 0 && (
                <ul className="mt-12 border-t border-charcoal/15">
                  {ahead.map((event) => (
                    <EventRow key={event.id} event={event} />
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="mt-6 max-w-xl border-l-2 border-crimson pl-5 leading-relaxed text-charcoal/70">
              {filter ? `No upcoming events under ${filter} at the moment.` : "No upcoming events at the moment."} New ones will be
              announced here.
            </p>
          )}
        </section>

        {past.length > 0 && (
          <section aria-labelledby="past-events" className="mt-24">
            <h2 id="past-events" className="font-serif text-3xl tracking-tight sm:text-4xl">
              Past events
            </h2>
            {[...years].map(([year, list]) => (
              <div key={year} className="mt-10 grid border-t border-charcoal/15 lg:grid-cols-12">
                <p className="pt-6 font-serif text-4xl tracking-tight text-forest tabular-nums lg:sticky lg:top-28 lg:col-span-3 lg:self-start lg:text-5xl">
                  {year}
                </p>
                <ul aria-label={`Events in ${year}`} className="lg:col-span-9">
                  {list.map((event) => (
                    <EventRow key={event.id} event={event} small />
                  ))}
                </ul>
              </div>
            ))}
            {past.length > shown && (
              <button
                type="button"
                onClick={() => go(filter && filter.toLowerCase(), shown + PAGE)}
                className="mt-10 rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep"
              >
                Show more past events
              </button>
            )}
          </section>
        )}
      </motion.div>
    </div>
  );
}
