import Image from "next/image";
import Link from "next/link";
import { Mixed, Prose, textLanguage } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { ReadingActions } from "@/components/publications/reading";
import { Eyebrow } from "@/components/ui/section-heading";
import { resourceSections } from "@/content/resources";
import type { ResourceIntro, SiteResource } from "@/lib/cms/queries";

/*
 * What an administrator sees before publishing: everything that visitors would
 * get, and nothing that is private. The pages themselves come later and may
 * place it differently.
 */

function Shell({ children, eyebrow, note, title }: { children: React.ReactNode; eyebrow: string; note: string; title: string }) {
  return (
    <section aria-labelledby="page-title" className="bg-atmosphere-light border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32">
      <div className="container-x">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 id="page-title" lang={textLanguage(title)} className="mt-6 max-w-4xl font-serif text-4xl leading-[1.12] font-light tracking-tight text-balance break-words sm:text-6xl">
          <Mixed text={title} serif />
        </h1>
        <p className="mt-6 max-w-2xl border-l-2 border-crimson pl-5 text-sm text-charcoal/75">{note}</p>
        {children}
      </div>
    </section>
  );
}

function Fact({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="border-t border-charcoal/15 py-4 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-6">
      <dt className="text-sm text-charcoal/75">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
const Text = ({ children }: { children: string }) => (
  <span lang={textLanguage(children)}>
    <Mixed text={children} />
  </span>
);

export function ResourcePreview({ resource: r }: { resource: SiteResource }) {
  return (
    <Shell
      eyebrow={r.section ? resourceSections[r.section].label : "No section yet"}
      title={r.title || "Untitled"}
      note="The last saved draft, with everything that visitors would get. What is missing here is empty, private or not used in this section. The page itself will look different."
    >
      {r.summary && (
        <p lang={textLanguage(r.summary)} className="mt-8 max-w-2xl text-lg leading-relaxed break-words text-charcoal/80">
          <Mixed text={r.summary} />
        </p>
      )}
      <div className="mt-10">
        {r.pdf || r.link ? <ReadingActions issue={{ link: r.link, pdf: r.pdf, title: r.title }} on="light" /> : <p className="border-l-2 border-crimson pl-5 text-charcoal/75">No PDF and no link yet.</p>}
      </div>
      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <dl className="min-w-0 self-start border-b border-charcoal/15 lg:col-span-8">
          {r.type && <Fact label="Type">{r.type}</Fact>}
          {r.authors.length > 0 && (
            <Fact label={r.authors.length === 1 ? "Author" : "Authors"}>
              <ul className="space-y-1">
                {r.authors.map(({ affiliation, name }, i) => (
                  <li key={i}>
                    <Text>{name}</Text>
                    {affiliation && (
                      <span className="text-charcoal/75">
                        , <Text>{affiliation}</Text>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Fact>
          )}
          {r.institution && (
            <Fact label="Institution">
              <Text>{r.institution}</Text>
            </Fact>
          )}
          {r.publishedIn && (
            <Fact label="Published in">
              <Text>{r.publishedIn}</Text>
            </Fact>
          )}
          {r.date && <Fact label="Date">{r.date}</Fact>}
          {r.language && <Fact label="Language">{r.language}</Fact>}
          {r.subjects.length > 0 && <Fact label="Subjects">{r.subjects.map(({ label }) => label).join(", ")}</Fact>}
          {r.licence && <Fact label="Licence">{r.licence}</Fact>}
          {r.summit && (
            <Fact label="Related Summit">
              <Link href={r.summit.href} className="underline underline-offset-4 hover:text-forest">
                {r.summit.title}
              </Link>
            </Fact>
          )}
          {r.featured && <Fact label="Order">Shown first on its page</Fact>}
          <Fact label="Address">{r.href ?? "Not known yet"}</Fact>
        </dl>
        {r.cover && (
          <div className="lg:col-span-4">
            <Image
              src={r.cover.src}
              alt={r.cover.alt}
              width={r.cover.width}
              height={r.cover.height}
              unoptimized={r.cover.unoptimized}
              style={{ width: widthWithin(r.cover, "70vh") }}
              className="h-auto rounded-lg bg-sage"
            />
          </div>
        )}
      </div>
      {r.abstract && (
        <div className="mt-14 max-w-3xl">
          <h2 className="font-serif text-3xl tracking-tight">Abstract</h2>
          <Prose text={r.abstract} className="mt-6 leading-relaxed text-charcoal/85" />
        </div>
      )}
    </Shell>
  );
}

export function ResourcePagesPreview({ pages }: { pages: ResourceIntro[] }) {
  return (
    <Shell eyebrow="Resource Pages" title="The three introductions" note="As last saved. They are published together. The pages themselves will look different.">
      {!pages.length && <p className="mt-10">Nothing has been saved yet.</p>}
      {pages.map(({ about, introduction, label, portal, quotation, section }) => (
        <section key={section} aria-labelledby={`intro-${section}`} className="mt-14 max-w-3xl border-t border-charcoal/15 pt-8">
          <h2 id={`intro-${section}`} className="font-serif text-3xl tracking-tight">
            {label}
          </h2>
          <Prose text={introduction} className="mt-5 text-lg leading-relaxed" />
          {quotation && (
            <blockquote lang={textLanguage(quotation.text)} className="mt-8 border-l-2 border-forest pl-6 font-serif text-2xl leading-snug">
              <Mixed text={quotation.text} serif />
              {quotation.by && (
                <footer lang={textLanguage(quotation.by)} className="mt-3 font-sans text-sm text-charcoal/75">
                  {quotation.by}
                </footer>
              )}
            </blockquote>
          )}
          {about && <Prose text={about} className="mt-6 leading-relaxed text-charcoal/80" />}
          {portal && (
            <div className="mt-8">
              <h3 className="font-medium">ESC Research Portal</h3>
              <Prose text={portal} className="mt-2 leading-relaxed text-charcoal/80" />
            </div>
          )}
        </section>
      ))}
    </Shell>
  );
}
