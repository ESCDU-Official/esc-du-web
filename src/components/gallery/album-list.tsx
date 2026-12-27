"use client";

import Image from "next/image";
import Link from "next/link";
import { useReducer, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { EventImage } from "@/components/events/event-image";
import { EASE, ImageReveal, Reveal } from "@/components/motion/reveal";
import { countPhotographs } from "@/content/albums";
import type { AlbumSummary } from "@/lib/cms/queries";
import { photoRows } from "@/lib/photo-rows";

const PAGE = 12;
const RHYTHM = [3, 3.8, 2.7];
/** The tallest a cover can be, in rem. */
const TALLEST = 34;

/**
 * Covers keep their own shape. Only extreme ones, such as panoramas, are
 * trimmed a little so that their title still has room.
 */
const ratioOf = ({ cover }: AlbumSummary) => (cover ? Math.min(1.9, Math.max(0.66, cover.width / cover.height)) : 1.5);

/** The chosen year and the length of the list, kept in the page's address as in the event list, so that Back returns to the same view. */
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
    year: Number(address.get("year")) || null,
    shown: Math.max(PAGE, Number(address.get("show")) || 0),
    go(year: number | null, shown = PAGE) {
      const next = new URLSearchParams();
      if (year) next.set("year", String(year));
      if (shown > PAGE) next.set("show", String(shown));
      window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
      refresh();
    },
  };
}

function Cover({ album, sizes }: { album: AlbumSummary; sizes: string }) {
  const { cover } = album;
  return (
    <div className="relative overflow-hidden rounded-[1.25rem] bg-sage" style={{ aspectRatio: ratioOf(album) }}>
      <ImageReveal className="absolute inset-0 overflow-hidden">
        {cover ? (
          <Image
            src={cover.grid}
            alt={cover.alt}
            unoptimized={cover.unoptimized}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-[1.2s] ease-editorial group-hover:scale-[1.03]"
          />
        ) : (
          <EventImage sizes={sizes} />
        )}
      </ImageReveal>
    </div>
  );
}

function Facts({ album }: { album: AlbumSummary }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-charcoal/65">
      {album.draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
      {album.dateLabel && <span className="font-medium text-forest">{album.dateLabel}</span>}
      <span>{countPhotographs(album.count)}</span>
    </p>
  );
}

const titleLink = "transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest";

/** The latest album, with its title beside the cover. */
function LeadAlbum({ album }: { album: AlbumSummary }) {
  const ratio = ratioOf(album);
  return (
    <div role="listitem" className="group relative flex flex-col gap-6 lg:flex-row lg:items-end lg:gap-12">
      <div className="w-full shrink-0 lg:w-[min(62%,var(--w))]" style={{ ["--w" as string]: `${ratio * 38}rem` }}>
        <Cover album={album} sizes={`(min-width: 1440px) ${Math.round(Math.min(823, ratio * 608))}px, (min-width: 1024px) ${Math.round(Math.min(57, ratio * 42))}vw, 92vw`} />
      </div>
      <div className="min-w-0 lg:pb-3">
        <h2 lang={album.language} className="font-serif text-3xl leading-tight tracking-tight text-balance break-words sm:text-5xl">
          <Link href={album.href} className={titleLink}>
            {album.title}
          </Link>
        </h2>
        <div className="mt-5">
          <Facts album={album} />
        </div>
      </div>
    </div>
  );
}

function AlbumRow({ albums }: { albums: AlbumSummary[] }) {
  const sum = albums.reduce((total, album) => total + ratioOf(album), 0);
  return (
    <div className="flex flex-col gap-x-6 gap-y-14 sm:max-w-[var(--most)] sm:flex-row" style={{ ["--most" as string]: `${sum * TALLEST}rem` }}>
      {albums.map((album) => {
        const share = Math.min(1, (sum * TALLEST) / 83) * (ratioOf(album) / sum);
        return (
          <div
            key={album.id}
            role="listitem"
            className="group relative min-w-0 sm:grow-[calc(var(--r)*100)] sm:basis-0"
            style={{ ["--r" as string]: ratioOf(album) }}
          >
            <Reveal y={20}>
              <Cover album={album} sizes={`(min-width: 1440px) ${Math.round(1328 * share)}px, (min-width: 640px) ${Math.ceil(92 * share)}vw, 92vw`} />
              <h2 lang={album.language} className="mt-5 font-serif text-2xl leading-snug tracking-tight text-balance break-words sm:text-[1.7rem]">
                <Link href={album.href} className={titleLink}>
                  {album.title}
                </Link>
              </h2>
              <div className="mt-2">
                <Facts album={album} />
              </div>
            </Reveal>
          </div>
        );
      })}
    </div>
  );
}

export function AlbumList({ albums }: { albums: AlbumSummary[] }) {
  const { go, shown, year } = useListAddress();
  const years = [...new Set(albums.flatMap((album) => album.year ?? []))];
  // An unknown year in the address shows everything.
  const filter = year && years.includes(year) ? year : null;
  const matching = albums.filter((album) => !filter || album.year === filter);
  const lead = matching.length === 1 || matching.length > 3;

  // Each page of the list is arranged by itself, so "Show more" never moves what is already there.
  const rows: AlbumSummary[][] = [];
  for (let from = 0; from < Math.min(shown, matching.length); from += PAGE) {
    const part = matching.slice(from + (lead && from === 0 ? 1 : 0), from + PAGE);
    rows.push(...photoRows(part.map(ratioOf), RHYTHM, 3).map((row) => row.map((i) => part[i])));
  }

  return (
    <div className="mt-14 mb-16">
      {/* With a single year there is nothing to filter. */}
      {years.length > 1 && (
        <Reveal delay={0.2}>
          <div role="group" aria-label="Filter albums by year" className="mb-14 inline-flex flex-wrap rounded-3xl bg-sage p-1 ring-1 ring-charcoal/10">
            {[null, ...years].map((name) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={filter === name}
                onClick={() => go(name)}
                className={`relative rounded-full px-4 py-2 text-sm tabular-nums transition-colors duration-300 ${filter === name ? "text-ivory" : "text-charcoal/70 hover:text-charcoal"}`}
              >
                {filter === name && (
                  <motion.span
                    layoutId="album-year"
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
        <div role="list" aria-label={filter ? `Photo albums from ${filter}` : "Photo albums, the latest first"} className="space-y-14 sm:space-y-20">
          {lead && <LeadAlbum album={matching[0]} />}
          {rows.map((row) => (
            <AlbumRow key={row[0].id} albums={row} />
          ))}
        </div>
        {matching.length > shown && (
          <button
            type="button"
            onClick={() => go(filter, shown + PAGE)}
            className="mt-14 rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep"
          >
            Show more albums
          </button>
        )}
      </motion.div>
    </div>
  );
}
