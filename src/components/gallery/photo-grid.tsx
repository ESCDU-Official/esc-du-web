"use client";

import Image from "next/image";
import { useCallback, useRef } from "react";
import { Reveal } from "@/components/motion/reveal";
import { Lightbox } from "@/components/gallery/lightbox";
import { useOpenPhoto } from "@/components/gallery/use-open-photo";
import type { AlbumPhoto } from "@/lib/cms/queries";
import { languageOf } from "@/lib/committee";
import { photoRows, sumOf } from "@/lib/photo-rows";

const RHYTHM = [2.4, 3.6, 2.9];
/** The tallest a row can be, in rem. */
const TALLEST = 40;

/**
 * Every photograph whole and in its given order, in rows of equal height. On
 * phones the rows dissolve: wide photographs take the full width, upright ones
 * stand in pairs. Each frame has its shape from the start, so nothing shifts
 * while photographs load.
 */
export function PhotoGrid({ photos, title }: { photos: AlbumPhoto[]; title: string }) {
  const { close, open, opened, show } = useOpenPhoto(photos.length);
  const frames = useRef<(HTMLButtonElement | null)[]>([]);
  const ratios = photos.map(({ height, width }) => width / height);

  /** What the grid has already loaded, to stand in while the large photograph arrives. */
  const loaded = useCallback((i: number) => {
    const image = frames.current[i]?.querySelector("img");
    return image?.complete && image.naturalWidth ? image.currentSrc : undefined;
  }, []);
  const frameOf = useCallback((i: number) => frames.current[i], []);

  return (
    <>
      <div role="list" aria-label="Photographs" className="flex flex-wrap items-start gap-x-3 gap-y-6 sm:block sm:space-y-6">
        {photoRows(ratios, RHYTHM).map((row) => {
          const sum = sumOf(row, ratios);
          return (
            <div key={row[0]} className="contents sm:flex sm:max-w-[var(--most)] sm:items-start sm:gap-5" style={{ ["--most" as string]: `${sum * TALLEST}rem` }}>
              {row.map((i) => {
                const { alt, caption, grid, unoptimized } = photos[i];
                const share = Math.min(1, (sum * TALLEST) / 83) * (ratios[i] / sum);
                return (
                  <div
                    key={i}
                    role="listitem"
                    className="min-w-0 grow-[calc(var(--r)*100)] basis-[calc(var(--r)*10rem)] sm:basis-0"
                    style={{ ["--r" as string]: ratios[i] }}
                  >
                    <Reveal as="figure" y={18}>
                      <button
                        ref={(frame) => {
                          frames.current[i] = frame;
                        }}
                        type="button"
                        onClick={() => open(i)}
                        aria-haspopup="dialog"
                        className="group/photo relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-sage"
                        style={{ aspectRatio: ratios[i] }}
                      >
                        <Image
                          src={grid}
                          alt={alt}
                          unoptimized={unoptimized}
                          fill
                          sizes={`(min-width: 1440px) ${Math.round(1328 * share)}px, (min-width: 640px) ${Math.ceil(92 * share)}vw, ${ratios[i] < 1 ? 50 : 92}vw`}
                          className="object-cover transition-transform duration-[1.2s] ease-editorial group-hover/photo:scale-[1.02]"
                        />
                      </button>
                      {caption && (
                        <figcaption lang={languageOf(caption)} className="mt-2.5 text-sm leading-relaxed break-words text-charcoal/70">
                          {caption}
                        </figcaption>
                      )}
                    </Reveal>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <Lightbox photos={photos} title={title} opened={opened} loaded={loaded} frameOf={frameOf} onShow={show} onClose={close} />
    </>
  );
}
