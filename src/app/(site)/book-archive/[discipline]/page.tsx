import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookList } from "@/components/books/book-list";
import { occurringIn } from "@/components/books/occurring";
import { Opening } from "@/components/books/opening";
import { NotListed } from "@/components/layout/not-listed";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { ARCHIVE, BOOK_PAGE, BOOKS_IN_PAGE, disciplineKeys, disciplines, isDiscipline, type Discipline } from "@/content/books";
import { pageIntros } from "@/content/site";
import { getBookIntro, getBooks } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

type Props = PageProps<"/book-archive/[discipline]">;

export const generateStaticParams = () => disciplineKeys.map((discipline) => ({ discipline }));
/** There are no others: any other name is answered with the ordinary page for a wrong address. */
export const dynamicParams = false;

const describe = (key: Discipline) =>
  `Books on ${disciplines[key].toLowerCase()} from the ESC Book Archive: what they are about and where to find them.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { discipline } = await params;
  if (!isDiscipline(discipline)) return { title: "Page not found", robots: { index: false } };
  const intro = await getBookIntro();
  return { title: `${disciplines[discipline]} | Book Archive`, description: intro?.disciplines[discipline] || describe(discipline), ...(await pageTags(`${ARCHIVE}/${discipline}`)) };
}

export default async function DisciplinePage({ params }: Props) {
  const { discipline } = await params;
  if (!isDiscipline(discipline)) notFound();
  const [{ books, preview }, intro] = await Promise.all([getBooks(), getBookIntro()]);
  const introduction = intro?.disciplines[discipline] || describe(discipline);
  const title = disciplines[discipline];
  if (!books.length && !preview) return <PagePlaceholder eyebrow={pageIntros.bookArchive.title} title={title} description={introduction} back={{ label: "All disciplines", href: ARCHIVE }} />;

  const own = books.filter((book) => book.disciplines.includes(discipline));
  const back = (
    <p className="text-sm font-medium text-forest">
      <Link href={ARCHIVE} className="underline decoration-forest/40 underline-offset-4 transition-colors duration-300 hover:text-forest-deep">
        Book Archive
      </Link>
    </p>
  );
  return (
    <>
      <Opening books={books} current={discipline} introduction={introduction} lead={back} title={title} />
      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x">
          {own.length ? (
            <BookList key={discipline} discipline={discipline} first={preview || own.length <= BOOKS_IN_PAGE ? own : own.slice(0, BOOK_PAGE)} occurring={occurringIn(own)} total={own.length} />
          ) : (
            <div className="max-w-xl border-l-2 border-crimson pl-5">
              <NotListed />
              <h2 className="font-serif text-2xl tracking-tight">This shelf is still empty</h2>
              <p className="mt-2 leading-relaxed text-charcoal/75">
                No book on {title.toLowerCase()} is in the archive yet.{" "}
                <Link href={ARCHIVE} className="font-medium text-forest underline underline-offset-4">
                  See every book
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
