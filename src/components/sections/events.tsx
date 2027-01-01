"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { EventImage } from "@/components/events/event-image";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { ScrollRise } from "@/components/motion/scroll-rise";
import { Carousel } from "@/components/ui/carousel";
import { Signal } from "@/components/ui/signal";
import { ImageReveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import type { EventItem, HomepageContent } from "@/content/site";
import { dateParts, statusAt, statusLabel } from "@/lib/event-times";
import { useNow } from "@/lib/use-now";

const FILTERS = ["All", "Upcoming", "Past"] as const;
type Filter = (typeof FILTERS)[number];

function EventCard({ event }: { event: EventItem }) {
  const d = dateParts(event.date);
  const upcoming = event.status !== "past";
  return (
    <article className="signal-host group/ev relative flex h-full flex-col overflow-hidden rounded-[1.25rem] bg-white/70 ring-1 ring-charcoal/10 transition-[box-shadow,transform,--tw-ring-color] duration-700 ease-editorial hover:-translate-y-1.5 hover:shadow-[0_40px_60px_-35px_rgb(15_61_39/0.5)] hover:ring-forest/30 focus-within:-translate-y-1.5 focus-within:ring-forest/40">
      <div className="relative aspect-[16/11] overflow-hidden">
        <ImageReveal className="absolute inset-0 overflow-hidden">
          <EventImage
            image={event.image}
            sizes="(min-width: 640px) 26rem, 85vw"
            className={`transition-[transform,filter] duration-[1.2s] ease-editorial group-hover/ev:scale-[1.07] ${upcoming ? "" : "grayscale group-hover/ev:grayscale-0"}`}
          />
        </ImageReveal>
        <div className="absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
        <time
          dateTime={event.date}
          className={`absolute bottom-4 left-4 flex flex-col items-center rounded-xl px-4 py-3 leading-none text-ivory shadow-lg ${upcoming ? "bg-crimson-ink" : "bg-charcoal/85 backdrop-blur"}`}
        >
          <span className="font-serif text-4xl">{d.day}</span>
          <span className="mt-1.5 text-[0.6rem] font-medium uppercase tracking-[0.2em]">
            {d.month} {d.year}
          </span>
        </time>
        <span
          className={`absolute top-4 left-4 rounded-full px-3 py-1 text-[0.6rem] font-medium uppercase tracking-[0.2em] backdrop-blur ${upcoming ? "bg-ivory/90 text-forest" : "bg-charcoal/60 text-ivory/80"}`}
        >
          {statusLabel(event.status, event.span)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-charcoal/70">{event.category}</p>
          <Signal className="h-5 w-16 text-forest/60" />
        </div>
        <h3 lang={event.language} className="mt-2 font-serif text-2xl leading-tight tracking-tight">
          <Link href={event.href} draggable={false} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <p lang={event.language} className="mt-3 line-clamp-5 text-sm leading-relaxed text-charcoal/70">
          {event.description}
        </p>
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <ul className="space-y-1.5 text-xs text-charcoal/70">
            {event.time && (
              <li className="flex items-center gap-2">
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                {event.time}
              </li>
            )}
            {event.venue && (
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                {event.venue}
              </li>
            )}
          </ul>
          <span
            aria-hidden="true"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-charcoal/15 transition-colors duration-300 group-hover/ev:border-forest group-hover/ev:bg-forest group-hover/ev:text-ivory"
          >
            <ArrowUpRight className="size-5 transition-transform duration-500 ease-editorial group-hover/ev:translate-x-0.5 group-hover/ev:-translate-y-0.5 group-hover/ev:rotate-45" />
          </span>
        </div>
      </div>
    </article>
  );
}

const NOTHING: Record<Filter, string> = {
  All: "New events will be announced here.",
  Upcoming: "No upcoming events at the moment. New ones will be announced here.",
  Past: "No past events to show yet.",
};

export function Events({ description, items, builtAt = 0 }: HomepageContent["events"]) {
  const [filter, setFilter] = useState<Filter>("All");
  const now = useNow(items.flatMap(({ span }) => (span ? [span.starts, span.ends] : [])), builtAt);
  const events = items.map((e) => (e.span ? { ...e, status: statusAt(now, e.span) } : e));
  // An event that is under way is still ahead of the visitor, so it stays with the upcoming ones.
  const list = events.filter((e) => filter === "All" || (filter === "Past") === (e.status === "past"));

  return (
    <section
      id="events"
      data-thread="light"
      aria-labelledby="events-title"
      className="bg-atmosphere-light relative overflow-hidden py-24 sm:py-32 lg:py-40"
    >
      <div className="container-x flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          ripple
          id="events-title"
          index="05"
          eyebrow="Events"
          title="On the"
          accent="calendar."
          description={description}
        />
        <Reveal delay={0.2} className="flex shrink-0 flex-col items-start gap-5 lg:items-end">
          {/* Segmented filter */}
          {events.length > 0 && (
            <div role="group" aria-label="Filter events" className="inline-flex flex-wrap rounded-3xl bg-sage p-1 ring-1 ring-charcoal/10">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={`relative rounded-full px-4 py-2 text-sm transition-colors duration-300 ${filter === f ? "text-ivory" : "text-charcoal/70 hover:text-charcoal"}`}
                >
                  {filter === f && (
                    <motion.span
                      layoutId="event-filter"
                      className="absolute inset-0 rounded-full bg-forest"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <span className="relative">{f}</span>
                </button>
              ))}
            </div>
          )}
          <ButtonLink href="/events" variant="outline">
            View All Events
          </ButtonLink>
        </Reveal>
      </div>

      <ScrollRise>
      <motion.div
        key={filter}
        className="mt-14 lg:mt-20"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {list.length ? (
          <Carousel label={`${filter} events`} slideClassName="w-[85vw] sm:w-[24rem] lg:w-[26rem]">
            {list.map((e) => (
              <EventCard key={e.slug} event={e} />
            ))}
          </Carousel>
        ) : (
          <div className="container-x">
            <p role="status" className="border-t border-charcoal/15 pt-8 font-serif text-2xl tracking-tight text-charcoal/65 sm:text-3xl">
              {NOTHING[filter]}
            </p>
          </div>
        )}
      </motion.div>
      </ScrollRise>
    </section>
  );
}
