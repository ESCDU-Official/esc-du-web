"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { playerAddress, watchAddress } from "@/content/video";
import { brand } from "@/content/site";

type Poster = { alt: string; height: number; src: string; unoptimized: boolean; width: number };

const PLAYER = "https://www.youtube-nocookie.com";
/** YouTube reports a video that is gone, private, or not allowed on other websites. */
const reportsError = (data: unknown) => {
  try {
    return (JSON.parse(String(data)) as { event?: string }).event === "onError";
  } catch {
    return false;
  }
};

/**
 * A YouTube video that costs nothing until someone wants it. The page itself
 * holds only our own picture and a button: YouTube is not contacted, not even
 * for a thumbnail, and learns nothing before the button is pressed. The link
 * to YouTube works in every case, also without JavaScript.
 *
 * `id` must come from `videoId()`, never from an address as it was typed.
 */
export function VideoPlayer({ id, poster, title }: { id: string; poster?: Poster; title: string }) {
  const [playing, setPlaying] = useState(false);
  const [refused, setRefused] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!playing) return;
    // The button that had the focus is gone, so the player takes it.
    frame.current?.focus();
    const listen = ({ data, origin, source }: MessageEvent) => {
      if (origin === PLAYER && source === frame.current?.contentWindow && reportsError(data)) setRefused(true);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [playing]);

  /** Asks the player to report errors. Without an answer, YouTube's own message inside the player remains. */
  const subscribe = () => {
    for (const message of [{ event: "listening", id, channel: "widget" }, { event: "command", func: "addEventListener", args: ["onError"], id, channel: "widget" }]) {
      frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER);
    }
  };

  const wide = poster && poster.width / poster.height > 1.45 && poster.width / poster.height < 2.2;
  return (
    <div>
      {/* 16:9, and taller when enlarged letters need more room. "clip" lets it grow; "hidden" would not. */}
      <div className="relative grid aspect-video overflow-clip rounded-2xl bg-[linear-gradient(155deg,var(--color-forest)_0%,var(--color-forest-deep)_50%,var(--color-night)_100%)] text-ivory">
        {playing ? (
          <iframe
            ref={frame}
            src={playerAddress(id, window.location.origin)}
            title={title}
            onLoad={subscribe}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group relative flex min-w-0 cursor-pointer flex-col justify-end text-left focus-visible:outline-offset-[-6px] focus-visible:outline-mint">
            {poster ? (
              <Image
                src={poster.src}
                alt={poster.alt}
                fill
                preload
                sizes="(min-width: 1024px) 60rem, 94vw"
                unoptimized={poster.unoptimized}
                className={wide ? "object-cover" : "object-contain"}
              />
            ) : (
              <>
                {/* The curve of the covers, drawn here, instead of a picture that does not exist. */}
                <svg aria-hidden="true" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
                  {Array.from({ length: 11 }, (_, k) => (
                    <line key={k} x1="0" y1={30 + k * 30} x2="640" y2={30 + k * 30} stroke="white" strokeOpacity="0.18" strokeWidth="0.5" />
                  ))}
                  <path d="M-10 330 C 180 300, 380 210, 650 40" stroke="#d94b50" strokeOpacity="0.7" strokeWidth="3" fill="none" />
                </svg>
                <Image src={brand.mark.src} alt="" width={45} height={50} className="absolute top-5 left-5 h-10 w-auto sm:top-8 sm:left-8 sm:h-12" />
              </>
            )}
            {poster && <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-night/85 via-night/15 to-transparent" />}
            <span className="relative flex items-center gap-4 p-4 sm:gap-5 sm:p-7">
              <span
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-full bg-ivory text-forest-deep transition-transform duration-300 ease-editorial group-hover:scale-105 motion-reduce:transition-none sm:size-18"
              >
                <Play className="ml-1 size-6 fill-current sm:size-7" />
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-xl sm:text-2xl">
                  Play the video<span className="sr-only">: {title}</span>
                </span>
                <span className="mt-0.5 block text-sm text-ivory/85">Loads from YouTube when you press Play</span>
              </span>
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 flex flex-wrap items-baseline gap-y-1 text-sm text-charcoal/70">
        <span role="status">{refused && <strong className="mr-4 font-medium text-charcoal">This video cannot be played here.</strong>}</span>
        <a
          href={watchAddress(id)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 py-1 font-medium text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest"
        >
          Watch on YouTube
          <span className="sr-only"> (opens in a new tab)</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
      </p>
    </div>
  );
}
