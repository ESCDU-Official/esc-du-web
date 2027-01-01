import Image from "next/image";
import { Mixed, textLanguage } from "@/components/about/prose";
import type { Discipline } from "@/content/books";
import type { SiteBook } from "@/lib/cms/queries";

/** The cloth of each discipline, for its spine and for books without a picture. */
export const cloth: Record<Discipline, string> = {
  microeconomics: "bg-[linear-gradient(160deg,#23754c,var(--color-forest)_45%,#12482e)] text-ivory",
  macroeconomics: "bg-[linear-gradient(160deg,#1b3d2c,var(--color-night)_60%)] text-ivory",
  "development-economics": "bg-[linear-gradient(160deg,#bce5cb,var(--color-mint)_50%,#93cba7)] text-night",
  "behavioral-economics": "bg-[linear-gradient(160deg,#b53c42,#9c2f35_50%,#7c2328)] text-ivory",
  "political-economy": "bg-[linear-gradient(160deg,#fdfbf5,#ece6d6_55%,#ddd5c0)] text-forest-deep",
};

const NAMED = 3;
/** "Abhijit Banerjee, Esther Duflo", or the editors of a collection. */
export const makersOf = ({ authors, contributors }: Pick<SiteBook, "authors" | "contributors">) => {
  const editors = contributors.flatMap(({ name, role }) => (role === "editor" ? name : []));
  const names = authors.length ? authors : editors;
  const shown = names.length > NAMED + 1 ? [...names.slice(0, NAMED), "and others"] : names;
  return names.length ? `${!authors.length ? "Edited by " : ""}${shown.join(", ")}` : "";
};

/**
 * The front of a book. Without a picture it is a plain binding with the real
 * title and author, which does not pretend to be the printed cover.
 */
export function BookCover({ book, className = "", preload, sizes, tall }: { book: SiteBook; /** How large the picture may be. */ className?: string; preload?: boolean; sizes: string; /** For the page of the book. */ tall?: boolean }) {
  const { cover, disciplines, title } = book;
  const edge = "relative max-w-full min-w-0 rounded-l-[2px] rounded-r-md shadow-[0_26px_38px_-22px_rgb(10_31_21/0.6),0_4px_10px_-4px_rgb(10_31_21/0.3)]";
  // The hinge, where the cover meets the spine.
  const hinge = "after:pointer-events-none after:absolute after:inset-y-0 after:left-0 after:w-[7%] after:bg-[linear-gradient(to_right,rgb(0_0_0/0.16),rgb(255_255_255/0.12)_35%,rgb(0_0_0/0.14)_80%,transparent)]";
  if (cover) {
    return (
      <span className={`block overflow-hidden ${edge} ${hinge}`}>
        <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes={sizes} preload={preload} unoptimized={cover.unoptimized} className={`block h-auto w-auto max-w-full bg-sage object-contain ${className}`} />
      </span>
    );
  }
  const length = title.length;
  const size = tall ? (length > 90 ? "text-xl" : length > 45 ? "text-2xl" : "text-3xl") : length > 60 ? "text-[0.8125rem]" : length > 28 ? "text-base" : "text-xl";
  const makers = makersOf(book);
  return (
    <span aria-hidden="true" className={`flex aspect-[2/3] w-full flex-col justify-between overflow-hidden ${tall ? "p-8 pl-10" : "p-4 pl-5"} ${edge} ${hinge} ${cloth[disciplines[0] ?? "microeconomics"]} ${className}`}>
      <span lang={textLanguage(title)} className={`line-clamp-[8] font-serif leading-[1.18] tracking-tight break-words ${size}`}>
        <Mixed text={title} serif />
      </span>
      <span>
        <span className={`mb-3 block h-px w-8 bg-current opacity-60`} />
        <span lang={textLanguage(makers)} className={`line-clamp-3 break-words ${tall ? "text-base" : "text-xs leading-snug"}`}>
          <Mixed text={makers} />
        </span>
      </span>
    </span>
  );
}
