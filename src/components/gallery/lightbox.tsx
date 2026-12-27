"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { AlbumPhoto } from "@/lib/cms/queries";
import { languageOf } from "@/lib/committee";
import { getLenis } from "@/lib/smooth-scroll";

const button =
  "inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-ivory/25 text-ivory transition-[background-color,color,transform,opacity] duration-300 hover:bg-ivory hover:text-forest-deep active:scale-90 aria-disabled:pointer-events-none aria-disabled:opacity-30";

/** The space around the photograph: the bars above and below it. */
const BARS = "11rem";

/** The width the photograph really has on the screen. Very sharp screens get a little less than their full number of pixels, which nobody sees but saves a lot of traffic. */
function sizesOf({ height, width }: AlbumPhoto) {
  const shown = `min(100vw, calc((100vh - ${BARS}) * ${(width / height).toFixed(3)}))`;
  return `(min-width: 1024px) and (min-resolution: 1.5dppx) calc(${shown} * 0.7), ${shown}`;
}

/** Visitors who ask their browser to save data get only the photograph they look at. */
const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * One photograph at a time, over the whole screen.
 *
 * It is the browser's own modal dialog, which keeps the keyboard focus inside
 * and the page behind out of reach. The photographs stand side by side in a
 * strip that scrolls sideways, so swiping is the device's own scrolling.
 */
export function Lightbox({
  photos,
  title,
  opened,
  loaded,
  frameOf,
  onClose,
  onShow,
}: {
  photos: AlbumPhoto[];
  title: string;
  opened: number | null;
  loaded: (i: number) => string | undefined;
  frameOf: (i: number) => HTMLElement | null;
  onClose: () => void;
  onShow: (i: number) => void;
}) {
  const reduce = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  /** The photograph a button or key is scrolling to. Until it arrives, the ones passing by do not count. */
  const aim = useRef<number | null>(null);
  /** The photograph the visitor scrolled to, which is therefore in place already. */
  const reached = useRef<number | null>(null);
  /** Stays on the last photograph while the dialog fades out. */
  const [current, setCurrent] = useState(opened);
  const [arrived, setArrived] = useState<ReadonlySet<number>>(new Set());
  const [failed, setFailed] = useState<ReadonlySet<number>>(new Set());
  const isOpen = opened !== null;
  if (isOpen && opened !== current) setCurrent(opened);

  const jump = (i: number, behavior: ScrollBehavior) => {
    const box = strip.current;
    if (box) box.scrollTo({ left: i * box.clientWidth, behavior });
  };
  const go = (i: number) => {
    if (opened === null || i < 0 || i >= photos.length || i === opened) return;
    aim.current = i;
    reached.current = null;
    onShow(i);
    jump(i, reduce || Math.abs(i - opened) > 1 ? "instant" : "smooth");
  };

  const settle = useEffectEvent(() => {
    if (opened !== null) jump(opened, "instant");
  });
  const giveFocusBack = useEffectEvent((from: number) => frameOf(from)?.focus({ preventScroll: true }));

  useLayoutEffect(() => {
    const box = dialog.current;
    if (!isOpen || !box) return;
    const from = Number(new URLSearchParams(window.location.search).get("photo")) - 1;
    const y = window.scrollY;
    const { overflow, paddingRight } = document.body.style;
    // The page keeps its width without the scrollbar, so nothing behind moves.
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (bar > 0) document.body.style.paddingRight = `${bar}px`;
    getLenis()?.stop();
    box.showModal();
    aim.current = null;
    settle();
    // Turning a phone changes the width of every photograph.
    const watch = new ResizeObserver(() => settle());
    watch.observe(box);
    return () => {
      watch.disconnect();
      box.close();
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      getLenis()?.start();
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" });
      giveFocusBack(from);
    };
  }, [isOpen]);

  // Back and Forward between two photographs, or a changed address.
  useEffect(() => {
    if (opened !== null && opened !== aim.current && opened !== reached.current) settle();
  }, [opened]);

  const onScroll = () => {
    const box = strip.current;
    if (!box?.clientWidth || opened === null) return;
    const place = box.scrollLeft / box.clientWidth;
    const i = Math.min(photos.length - 1, Math.max(0, Math.round(place)));
    if (aim.current !== null) {
      if (Math.abs(place - aim.current) < 0.02) aim.current = null;
      return;
    }
    if (i !== opened) {
      reached.current = i;
      onShow(i);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || opened === null) return;
    const to = { ArrowLeft: opened - 1, ArrowRight: opened + 1, Home: 0, End: photos.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    go(to);
  };

  const photo = current === null ? undefined : photos[current];
  const label = photo && [photo.caption, photo.credit].some(Boolean);
  const mark = (set: typeof setArrived, i: number) => set((before) => (before.has(i) ? before : new Set(before).add(i)));
  // The neighbours wait until the photograph on show has arrived.
  const wanted = (i: number) =>
    i === current || arrived.has(i) || (current !== null && Math.abs(i - current) === 1 && (arrived.has(current) || failed.has(current)) && !savesData());

  return (
    <dialog
      ref={dialog}
      aria-label={`Photographs: ${title}`}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Browsers close a dialog by themselves when Escape is pressed twice.
      onClose={() => isOpen && onClose()}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden overscroll-contain bg-night text-ivory opacity-0 transition-[opacity,overlay,display] duration-300 transition-discrete backdrop:bg-night open:flex open:opacity-100 motion-reduce:transition-none starting:open:opacity-0"
    >
      <div className="flex h-20 shrink-0 items-center justify-between gap-6 px-5 sm:px-8 [@media(max-height:500px)]:h-14">
        <p className="min-w-0 truncate font-serif text-lg text-ivory/75">{title}</p>
        <button type="button" autoFocus onClick={onClose} aria-label="Close" className={button}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={strip}
        onScroll={onScroll}
        onPointerDown={() => (aim.current = null)}
        onWheel={() => (aim.current = null)}
        className="scrollbar-none flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain"
      >
        {current !== null &&
          photos.map((item, i) => {
            const near = Math.abs(i - current) <= 1;
            const standIn = near && !arrived.has(i) ? loaded(i) : undefined;
            return (
              <div
                key={i}
                role="group"
                aria-label={`Photograph ${i + 1} of ${photos.length}`}
                aria-hidden={i !== current || undefined}
                className="relative h-full w-full shrink-0 snap-center snap-always"
              >
                {standIn && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={standIn} alt="" aria-hidden="true" className="absolute inset-0 size-full object-contain sm:px-8" />
                )}
                {near && wanted(i) && (
                  <Image
                    src={item.src}
                    alt={item.alt}
                    unoptimized={item.unoptimized}
                    fill
                    loading="eager"
                    draggable={false}
                    sizes={sizesOf(item)}
                    onLoad={() => mark(setArrived, i)}
                    onError={() => mark(setFailed, i)}
                    className={`object-contain transition-opacity duration-500 motion-reduce:transition-none sm:px-8 ${arrived.has(i) ? "" : "opacity-0"}`}
                  />
                )}
                {near && !arrived.has(i) && (
                  <p className="absolute inset-x-0 bottom-3 text-center transition-opacity delay-700 duration-300 starting:opacity-0">
                    <span className={`rounded-full bg-night/80 px-4 py-2 text-sm ${failed.has(i) ? "" : "animate-pulse motion-reduce:animate-none"}`}>
                      {failed.has(i) ? "This photograph could not be loaded." : "Loading…"}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
      </div>

      <div className="flex min-h-24 shrink-0 items-center gap-6 px-5 py-4 sm:px-8 [@media(max-height:500px)]:min-h-16 [@media(max-height:500px)]:py-1">
        <div aria-live="polite" className="min-w-0 flex-1">
          <p className="font-serif text-lg tabular-nums">
            <span className="sr-only">Photograph </span>
            {(current ?? 0) + 1}
            <span className="text-ivory/60"> / {photos.length}</span>
          </p>
          {label && (
            <p className="mt-0.5 max-h-[4.5rem] max-w-3xl overflow-y-auto text-sm leading-relaxed break-words text-ivory/80">
              {photo.caption && <span lang={languageOf(photo.caption)}>{photo.caption}</span>}
              {photo.caption && photo.credit && " · "}
              {photo.credit && <span className="text-ivory/65">Image: {photo.credit}</span>}
            </p>
          )}
        </div>
        {photos.length > 1 && (
          <div className="flex gap-2">
            <button type="button" aria-label="Previous photograph" aria-disabled={current === 0} onClick={() => go((opened ?? 0) - 1)} className={button}>
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next photograph" aria-disabled={current === photos.length - 1} onClick={() => go((opened ?? 0) + 1)} className={button}>
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
