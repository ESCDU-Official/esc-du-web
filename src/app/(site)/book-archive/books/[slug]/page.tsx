import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Prose, textLanguage } from "@/components/about/prose";
import { BackToList, ShareArticle } from "@/components/blog/reading-tools";
import { BookCover } from "@/components/books/book-cover";
import { editionOf, Shelf } from "@/components/books/shelf";
import { WhilePriced } from "@/components/books/while-priced";
import { Reveal } from "@/components/motion/reveal";
import { DraftMark, Text } from "@/components/resources/parts";
import { ARCHIVE, contributorRoles, disciplines, isBookSlug, placeKinds, readingLevels, type ContributorRole, type PlaceKind } from "@/content/books";
import { contentLanguages } from "@/content/publications";
import { site } from "@/content/site";
import { getBook, getBooks, type BookPage } from "@/lib/cms/queries";
import { absolute, siteUrl } from "@/lib/site-url";
import { jsonLd } from "@/lib/structured-data";
import { pageTags } from "@/lib/cms/share";

type Props = PageProps<"/book-archive/books/[slug]">;
const BESIDE = 5;

// Built on the first visit, then kept until something is published.
export const generateStaticParams = () => [];

async function find({ params }: Props) {
  const { slug } = await params;
  // Anything else cannot be an address, so the database is not asked.
  return isBookSlug(slug) ? getBook(slug) : null;
}

const describe = ({ synopsis }: BookPage) => {
  const text = synopsis?.replace(/\s+/g, " ") ?? "";
  return text.length > 200 ? `${text.slice(0, 200).replace(/\s+\S*$/, "")} …` : text || undefined;
};
const named = (people: BookPage["contributors"], role: ContributorRole) => people.flatMap((person) => (person.role === role ? person.name : []));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const book = await find(props);
  if (!book) return { title: "Page not found", robots: { index: false } };
  const { authors, cover, href, language, title } = book;
  const share = await pageTags(href, cover);
  return {
    title: `${title} | Book Archive`,
    description: describe(book),
    ...share,
    openGraph: { ...share.openGraph, type: "book", title, description: describe(book), ...(authors.length && { authors }), locale: language === "bn" ? "bn_BD" : "en_US" },
  };
}

/** For search engines. The price is left out, because it does not last. */
function structuredData(book: BookPage) {
  const { authors, contributors, cover, disciplines: own, edition, href, isbn, language, publisher, synopsis, title, year } = book;
  const people = (names: string[]) => (names.length ? names.map((name) => ({ "@type": "Person", name })) : undefined);
  return jsonLd({
    "@type": "Book",
    name: title,
    url: absolute(href),
    image: absolute(cover?.src),
    abstract: synopsis,
    author: people(authors),
    editor: people(named(contributors, "editor")),
    translator: people(named(contributors, "translator")),
    bookEdition: edition,
    isbn: isbn?.replace(/[^\dX]/gi, ""),
    datePublished: year ? String(year) : undefined,
    inLanguage: language === "mixed" ? ["en", "bn"] : language,
    publisher: publisher ? { "@type": "Organization", name: publisher } : undefined,
    about: own.map((key) => disciplines[key]),
    isPartOf: { "@type": "WebSite", name: site.name, url: siteUrl },
  });
}

const Fact = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <div className="border-t border-charcoal/15 py-3.5">
    <dt className="text-sm text-charcoal/70">{label}</dt>
    <dd className="mt-0.5 leading-relaxed break-words">{children}</dd>
  </div>
);

function Places({ places }: Pick<BookPage, "places">) {
  const kinds = (Object.keys(placeKinds) as PlaceKind[]).filter((kind) => places.some((place) => place.kind === kind));
  return kinds.map((kind) => (
    <div key={kind} className="mt-7">
      <h3 className="text-sm font-medium text-forest">{placeKinds[kind].heading}</h3>
      <ul className="mt-2 divide-y divide-charcoal/15 border-y border-charcoal/15">
        {places
          .filter((place) => place.kind === kind)
          .map(({ link, name, note }, i) => (
            <li key={i} className="py-3 break-words">
              {link ? (
                <a href={link} target="_blank" rel="noopener noreferrer" className="group inline-flex max-w-full items-baseline gap-1.5 font-medium underline decoration-charcoal/30 underline-offset-4 transition-colors duration-300 hover:text-forest">
                  <span className="min-w-0 break-words">
                    <Text>{name}</Text>
                  </span>
                  <ArrowUpRight className="size-3.5 shrink-0 self-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <Text>{name}</Text>
              )}
              {note && (
                <p className="mt-0.5 text-sm text-charcoal/70">
                  <Text>{note}</Text>
                </p>
              )}
            </li>
          ))}
      </ul>
    </div>
  ));
}

export default async function BookPageView(props: Props) {
  const book = await find(props);
  if (!book) notFound();
  const { authors, contributors, disciplines: shelves, draft, edition, isbn, language, level, places, price, publisher, synopsis, synopsisBy, title, year } = book;
  const people = [
    { label: authors.length === 1 ? "Author" : "Authors", names: authors },
    ...(["editor", "translator"] as const).map((role) => {
      const names = named(contributors, role);
      return { label: `${contributorRoles[role]}${names.length === 1 ? "" : "s"}`, names };
    }),
  ].filter(({ names }) => names.length);
  // Those that follow it on its shelf, and then from the beginning again. So each book leads on to others.
  const shelf = shelves.length ? (await getBooks()).books.filter((other) => other.disciplines.includes(shelves[0])) : [];
  const at = shelf.findIndex(({ slug }) => slug === book.slug);
  const beside = [...shelf.slice(at + 1), ...shelf.slice(0, Math.max(at, 0))].slice(0, BESIDE);
  const size = title.length > 110 ? "text-3xl sm:text-4xl" : title.length > 50 ? "text-4xl sm:text-5xl" : "text-4xl sm:text-6xl xl:text-7xl";

  const finding = (places.length > 0 || price) && (
    <section aria-labelledby="find-title" className="self-start rounded-sm border-t-4 border-crimson bg-[#fdfcf8] px-7 pt-7 pb-8 shadow-[0_24px_50px_-30px_rgb(10_31_21/0.45)] ring-1 ring-charcoal/10">
      <h2 id="find-title" className="font-serif text-2xl tracking-tight">
        Where to find it
      </h2>
      <Places places={places} />
      {price && (
        <WhilePriced ends={price.ends}>
          <h3 className="mt-7 text-sm font-medium text-forest">Price</h3>
          <p className="mt-1 font-serif text-2xl tabular-nums">{price.label}</p>
          <p className="mt-1 text-sm text-charcoal/70">Checked on {price.checked}. It may differ from shop to shop.</p>
        </WhilePriced>
      )}
    </section>
  );

  return (
    <article aria-labelledby="page-title">
      {!book.preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(book) }} />}
      <header className="bg-atmosphere-light overflow-hidden pt-36 sm:pt-44">
        <div className="container-x grid items-end gap-x-14 gap-y-12 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-x-20">
          <Reveal className="order-last flex justify-center px-2 md:order-none">
            <div className="flex w-full max-w-64 justify-center md:max-w-none">
              <BookCover book={book} preload tall className={book.cover ? "max-h-[32rem]" : ""} sizes="(min-width: 1024px) 21rem, 17rem" />
            </div>
          </Reveal>
          <div className="min-w-0 self-center md:pb-14">
            <Reveal>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-forest">
                <Link href={ARCHIVE} className="underline decoration-forest/40 underline-offset-4 transition-colors duration-300 hover:text-forest-deep">
                  Book Archive
                </Link>
                {shelves.map((key, i) => (
                  <span key={key} className="inline-flex gap-x-3">
                    <span aria-hidden="true">{i ? "·" : "/"}</span>
                    <Link href={`${ARCHIVE}/${key}`} className="underline decoration-forest/40 underline-offset-4 transition-colors duration-300 hover:text-forest-deep">
                      {disciplines[key]}
                    </Link>
                  </span>
                ))}
                {draft && <DraftMark />}
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 id="page-title" lang={textLanguage(title)} className={`mt-6 font-serif leading-[1.1] font-light tracking-[-0.02em] text-balance break-words [&:lang(bn)]:leading-[1.35] ${size}`}>
                <Text serif>{title}</Text>
              </h1>
            </Reveal>
            <Reveal delay={0.14}>
              <dl className="mt-8 space-y-3">
                {people.map(({ label, names }) => (
                  <div key={label} className="grid grid-cols-[5rem_minmax(0,1fr)] items-baseline gap-x-4">
                    <dt className="text-sm text-charcoal/70">{label}</dt>
                    <dd className="min-w-0 font-serif text-xl break-words sm:text-2xl">
                      <Text serif>{names.join(", ")}</Text>
                    </dd>
                  </div>
                ))}
              </dl>
              {level && (
                <p className="mt-7 border-l-2 border-crimson pl-4 text-charcoal/80">
                  <span className="font-medium text-charcoal">{readingLevels[level].label}.</span> {readingLevels[level].about}.
                </p>
              )}
            </Reveal>
          </div>
        </div>
        {/* The shelf that it stands on. */}
        <div aria-hidden="true" className="h-3 bg-[#cfc6b1] shadow-[0_14px_22px_-10px_rgb(10_31_21/0.35)]" />
      </header>

      <div className="bg-atmosphere-light border-b border-charcoal/10 py-16 sm:py-24">
        <div className="container-x">
          <div className={`grid gap-x-16 gap-y-14 ${finding ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:gap-x-28" : ""}`}>
            <div className="min-w-0">
              {synopsis && (
                <section aria-labelledby="synopsis-title">
                  <h2 id="synopsis-title" className="flex items-center gap-4 font-serif text-3xl tracking-tight">
                    <span aria-hidden="true" className="h-0.5 w-8 bg-crimson" />
                    What it is about
                  </h2>
                  <Prose text={synopsis} className="mt-7 max-w-[44rem] text-lg leading-relaxed text-charcoal/85" />
                  {synopsisBy && (
                    <p className="mt-6 text-sm text-charcoal/70">
                      Synopsis by <Text>{synopsisBy}</Text>
                    </p>
                  )}
                </section>
              )}
              {(publisher || year || edition || language || isbn) && (
                <section aria-labelledby="edition-title" className="mt-14 max-w-[44rem]">
                  <h2 id="edition-title" className="mb-5 font-serif text-2xl tracking-tight">
                    This edition
                  </h2>
                  <dl className="grid border-b border-charcoal/15 sm:grid-cols-2 sm:gap-x-10">
                    {publisher && (
                      <Fact label="Publisher">
                        <Text>{publisher}</Text>
                      </Fact>
                    )}
                    {(edition || year) && (
                      <Fact label={edition ? "Edition" : "Year"}>
                        <Text>{editionOf(book)}</Text>
                      </Fact>
                    )}
                    {language && <Fact label="Language">{contentLanguages[language]}</Fact>}
                    {isbn && <Fact label="ISBN">{isbn}</Fact>}
                  </dl>
                </section>
              )}
            </div>
            {finding && (places.length || !price ? finding : <WhilePriced ends={price.ends}>{finding}</WhilePriced>)}
          </div>

          <aside aria-label="Book tools" className="mt-16 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-5 border-t border-charcoal/15 pt-6">
            <BackToList page={ARCHIVE} className="inline-flex items-center gap-2 text-sm font-medium text-forest hover:underline hover:underline-offset-4">
              All books
            </BackToList>
            <ShareArticle inRow noun="book" title={title} />
          </aside>

          {beside.length > 0 && (
            <section aria-labelledby="beside-title" className="mt-20">
              <div className="mb-10 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
                <h2 id="beside-title" className="font-serif text-3xl tracking-tight">
                  On the same shelf
                </h2>
                <Link href={`${ARCHIVE}/${shelves[0]}`} className="text-sm font-medium text-forest underline underline-offset-4">
                  {disciplines[shelves[0]]}
                </Link>
              </div>
              <Shelf books={beside} />
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
