import type { Metadata } from "next";
import { BookList } from "@/components/books/book-list";
import { Opening } from "@/components/books/opening";
import { occurringIn } from "@/components/books/occurring";
import { Shelf } from "@/components/books/shelf";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { AboutPage, NoEntriesYet } from "@/components/resources/page-parts";
import { Eyebrow } from "@/components/ui/section-heading";
import { ARCHIVE, BOOK_PAGE, BOOKS_IN_PAGE } from "@/content/books";
import { bookLinks, pageIntros } from "@/content/site";
import { getBookIntro, getBooks } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const placeholder = pageIntros.bookArchive;
/** How many recommended books stand in front. */
const IN_FRONT = 5;

export async function generateMetadata(): Promise<Metadata> {
  const intro = await getBookIntro();
  // Searches and filters are in the address, but they are all this one page.
  return { title: placeholder.title, description: intro?.introduction || placeholder.description, ...(await pageTags(ARCHIVE)) };
}

export default async function BookArchivePage() {
  const [{ books, preview }, intro] = await Promise.all([getBooks(), getBookIntro()]);
  const introduction = intro?.introduction || placeholder.description;
  // Until a book is published, the page stays as it is. An editor can look ahead.
  if (!books.length && !preview) return <PagePlaceholder {...placeholder} description={introduction} links={bookLinks} linksLabel="Disciplines" />;

  const recommended = books.filter(({ featured }) => featured).slice(0, IN_FRONT);
  return (
    <>
      <Opening books={books} introduction={introduction} lead={<Eyebrow>{placeholder.eyebrow}</Eyebrow>} title={placeholder.title} />
      {recommended.length > 0 && (
        <section aria-labelledby="recommended-title" className="border-b border-charcoal/10 bg-sage py-16 sm:py-24">
          <div className="container-x">
            <h2 id="recommended-title" className="mb-10 flex items-center gap-4 font-serif text-[length:min(1.875rem,9.4vw)] leading-[1.2] tracking-tight sm:text-4xl sm:leading-[1.11]">
              <span aria-hidden="true" className="h-0.5 w-8 shrink-0 bg-crimson" />
              Recommended reading
            </h2>
            <Shelf books={recommended} />
          </div>
        </section>
      )}
      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x">
          {books.length ? <BookList first={preview || books.length <= BOOKS_IN_PAGE ? books : books.slice(0, BOOK_PAGE)} occurring={occurringIn(books)} total={books.length} /> : <NoEntriesYet />}
          <AboutPage intro={intro} title="About the archive" />
        </div>
      </div>
    </>
  );
}
