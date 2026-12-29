"use client";

import { useState, useSyncExternalStore } from "react";
import { PhotoGrid } from "@/components/gallery/photo-grid";
import { countPhotographs } from "@/content/albums";
import type { AlbumPhoto } from "@/lib/cms/queries";

const FIRST = 9;
const never = () => () => {};

/** The Summit's own photographs, in the Gallery's grid. A shared link to a later one opens it. */
export function SummitPhotographs({ photos, title }: { photos: AlbumPhoto[]; title: string }) {
  const [asked, setAsked] = useState(false);
  const linked = useSyncExternalStore(never, () => Number(new URLSearchParams(window.location.search).get("photo")) > FIRST, () => false);
  const all = asked || linked || photos.length <= FIRST + 3;
  return (
    <>
      <PhotoGrid photos={all ? photos : photos.slice(0, FIRST)} title={title} />
      {!all && (
        <button
          type="button"
          onClick={() => setAsked(true)}
          className="mt-10 rounded-full border border-charcoal/45 px-6 py-3.5 text-sm font-medium transition-colors duration-300 hover:border-forest hover:bg-forest hover:text-ivory"
        >
          Show all {countPhotographs(photos.length)}
        </button>
      )}
    </>
  );
}
