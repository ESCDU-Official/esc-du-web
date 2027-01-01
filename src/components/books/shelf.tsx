import Link from "next/link";
import { Mixed, textLanguage } from "@/components/about/prose";
import { DraftMark } from "@/components/resources/parts";
import { readingLevels } from "@/content/books";
import { contentLanguages } from "@/content/publications";
import type { SiteBook } from "@/lib/cms/queries";
import { BookCover, makersOf } from "./book-cover";

/** "2nd edition, 2011": what tells two editions of one book apart. */
export const editionOf = ({ edition, year }: Pick<SiteBook, "edition" | "year">) =>
  [edition && (/edition|সংস্করণ/i.test(edition) ? edition : `${edition} edition`), year].filter(Boolean).join(", ");

/** Books that stand on shelves with the front towards the visitor. */
export function Shelf({ as: Heading = "h3", books, label }: { as?: "h2" | "h3"; books: SiteBook[]; label?: string }) {
  return (
    <ul aria-label={label} className="-mx-3 grid grid-cols-2 gap-y-12 sm:-mx-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {books.map((book) => {
        const makers = makersOf(book);
        const details = [editionOf(book), book.language && book.language !== "en" && contentLanguages[book.language], book.level && readingLevels[book.level].label].filter(Boolean).join(" · ");
        return (
          <li key={book.slug} className="group relative flex min-w-0 flex-col">
            {/* The board of the shelf runs on from book to book. */}
            <div className="flex h-60 items-end justify-center border-b-[7px] border-[#d8d0bd] px-3 shadow-[0_12px_14px_-13px_rgb(10_31_21/0.45)] sm:h-72 sm:px-4">
              <span className="flex w-full max-w-40 origin-bottom justify-center transition-transform duration-500 ease-editorial group-hover:-translate-y-2 sm:max-w-44">
                <BookCover book={book.cover ? { ...book, cover: { ...book.cover, alt: "" } } : book} className={book.cover ? "max-h-56 sm:max-h-64" : ""} sizes="11rem" />
              </span>
            </div>
            <div className="min-w-0 px-3 pt-5 sm:px-4">
              <Heading lang={textLanguage(book.title)} className="font-serif text-lg leading-snug tracking-tight break-words sm:text-xl">
                <Link href={book.href} prefetch={false} className="line-clamp-4 transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest">
                  <Mixed text={book.title} serif />
                </Link>
              </Heading>
              {makers && (
                <p lang={textLanguage(makers)} className="mt-1.5 text-sm leading-relaxed break-words text-charcoal/80">
                  <Mixed text={makers} />
                </p>
              )}
              {details && (
                <p lang={textLanguage(details)} className="mt-1 text-sm leading-relaxed break-words text-charcoal/70">
                  <Mixed text={details} />
                </p>
              )}
              {book.draft && (
                <p className="mt-2">
                  <DraftMark />
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
