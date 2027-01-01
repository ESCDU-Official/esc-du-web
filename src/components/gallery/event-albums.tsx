import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { countPhotographs } from "@/content/albums";
import type { AlbumSummary } from "@/lib/cms/queries";

/** On an event's page: its photo albums, as quietly as its documents. */
export function EventAlbums({ albums }: { albums: AlbumSummary[] }) {
  if (!albums.length) return null;
  return (
    <Reveal className="mt-14 max-w-[44rem]">
      <h2 className="font-serif text-2xl tracking-tight">Photographs</h2>
      <ul className="mt-4 border-t border-charcoal/15">
        {albums.map((album) => (
          <li key={album.id} className="border-b border-charcoal/15">
            <Link href={album.href} className="group flex items-baseline justify-between gap-4 py-4 transition-colors duration-300 hover:text-forest">
              <span lang={album.language} className="min-w-0 break-words">
                {album.title}
              </span>
              <span className="flex shrink-0 items-center gap-2 text-sm text-charcoal/65">
                {[album.draft && "Draft", countPhotographs(album.count)].filter(Boolean).join(", ")}
                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
