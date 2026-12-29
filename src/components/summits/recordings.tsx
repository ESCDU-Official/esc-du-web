"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { VideoPlayer } from "@/components/media/video-player";
import { textLanguage } from "@/components/about/prose";

export type Recording = { title: string; video: string; /** Where it was, such as the day of its session. */ note?: string };
const FIRST = 8;

/** One player, and the list of what it can show. YouTube is contacted only when Play is pressed. */
export function RecordingPlayer({ recordings }: { recordings: Recording[] }) {
  const [current, setCurrent] = useState(0);
  const [all, setAll] = useState(recordings.length <= FIRST + 2);
  const shown = recordings[current];
  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="min-w-0 self-start lg:sticky lg:top-40">
        <p lang={textLanguage(shown.title)} aria-live="polite" className="mb-5 font-serif text-2xl leading-snug break-words sm:text-3xl">
          {shown.title}
        </p>
        <VideoPlayer key={shown.video + current} id={shown.video} title={shown.title} />
      </div>
      {recordings.length > 1 && (
        <div className="min-w-0">
          <ol className="border-t border-charcoal/15">
            {recordings.slice(0, all ? undefined : FIRST).map(({ note, title }, i) => (
              <li key={i} className="border-b border-charcoal/15">
                <button type="button" aria-pressed={i === current} onClick={() => setCurrent(i)} className="group flex w-full items-start gap-4 py-4 text-left">
                  <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition-colors duration-300 ${i === current ? "border-forest bg-forest text-ivory" : "border-charcoal/45 group-hover:border-forest group-hover:text-forest"}`}>
                    <Play className="ml-0.5 size-3 fill-current" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span lang={textLanguage(title)} className="block leading-snug break-words">
                      {title}
                    </span>
                    {note && <span className="mt-1 block text-sm text-charcoal/75">{note}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {!all && (
            <button type="button" onClick={() => setAll(true)} className="mt-6 rounded-full border border-charcoal/45 px-6 py-3 text-sm font-medium transition-colors duration-300 hover:border-forest hover:bg-forest hover:text-ivory">
              Show all {recordings.length} recordings
            </button>
          )}
        </div>
      )}
    </div>
  );
}
