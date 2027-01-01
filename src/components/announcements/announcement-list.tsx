"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { EASE, Reveal } from "@/components/motion/reveal";
import type { AnnouncementSummary } from "@/lib/cms/queries";
import { AnnouncementMeta } from "./meta";

const ALL = "All";
const PAGE = 10;

export function AnnouncementList({ announcements }: { announcements: AnnouncementSummary[] }) {
  const [filter, setFilter] = useState(ALL);
  const [shown, setShown] = useState(PAGE);
  const filters = [ALL, ...new Set(announcements.map((a) => a.category))];
  const matching = announcements.filter((a) => filter === ALL || a.category === filter);
  const [first, ...rest] = matching.slice(0, shown);

  return (
    <div className="mt-14">
      {/* With a single category there is nothing to filter. */}
      {filters.length > 2 && (
        <Reveal delay={0.2}>
          <div
            role="group"
            aria-label="Filter announcements"
            className="mb-10 inline-flex flex-wrap rounded-3xl bg-sage p-1 ring-1 ring-charcoal/10"
          >
            {filters.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={filter === name}
                onClick={() => {
                  setFilter(name);
                  setShown(PAGE);
                }}
                className={`relative rounded-full px-4 py-2 text-sm transition-colors duration-300 ${filter === name ? "text-ivory" : "text-charcoal/70 hover:text-charcoal"}`}
              >
                {filter === name && (
                  <motion.span
                    layoutId="announcement-filter"
                    className="absolute inset-0 rounded-full bg-forest"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className="relative">{name}</span>
              </button>
            ))}
          </div>
        </Reveal>
      )}

      <motion.div
        key={filter}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE, delay: filter === ALL ? 0.2 : 0 }}
      >
        <article
          lang={first.language}
          className={`group relative grid grid-cols-1 overflow-hidden rounded-2xl bg-white/70 ring-1 ring-charcoal/10 transition-shadow duration-500 hover:shadow-xl hover:shadow-forest-deep/10 ${first.image ? "lg:grid-cols-2" : ""}`}
        >
          {first.image && (
            <div className="relative aspect-[16/10] overflow-hidden bg-sage lg:aspect-auto lg:min-h-96">
              <Image
                src={first.image.src}
                alt={first.image.alt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                unoptimized={first.image.unoptimized}
                className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
              />
            </div>
          )}
          <div className="flex min-w-0 flex-col justify-center p-7 sm:p-10 lg:p-12">
            <AnnouncementMeta announcement={first} />
            <h2 className="mt-5 max-w-3xl font-serif text-[length:min(1.875rem,9.4vw)] leading-tight tracking-tight text-balance break-words sm:text-4xl">
              <Link href={`/announcements/${first.slug}`} className="after:absolute after:inset-0 group-hover:text-forest">
                {first.title}
              </Link>
            </h2>
            {first.summary && <p className="mt-4 max-w-2xl break-words leading-relaxed text-charcoal/70">{first.summary}</p>}
            <p lang="en" aria-hidden="true" className="mt-7 flex items-center gap-2 text-sm font-medium text-forest">
              Read announcement
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </p>
          </div>
        </article>

        {rest.length > 0 && (
          <ul className="mt-12 border-t border-charcoal/15">
            {rest.map((a) => (
              <li key={a.id} lang={a.language} className="group relative border-b border-charcoal/15 py-8">
                <div className="flex items-start justify-between gap-6">
                  <div className="min-w-0">
                    <AnnouncementMeta announcement={a} />
                    <h2 className="mt-3 max-w-3xl font-serif text-2xl leading-snug tracking-tight break-words sm:text-3xl">
                      <Link
                        href={`/announcements/${a.slug}`}
                        className="transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest"
                      >
                        {a.title}
                      </Link>
                    </h2>
                    {a.summary && <p className="mt-3 max-w-2xl break-words leading-relaxed text-charcoal/70">{a.summary}</p>}
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="mt-1 size-5 shrink-0 text-charcoal/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </motion.div>

      {matching.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE)}
          className="mt-10 rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep"
        >
          Show more announcements
        </button>
      )}
    </div>
  );
}
