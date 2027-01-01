import { Introduction } from "@/components/resources/page-parts";
import { RevealWords } from "@/components/motion/kinetic-text";
import { Reveal } from "@/components/motion/reveal";
import { disciplineKeys, type Discipline } from "@/content/books";
import type { SiteBook } from "@/lib/cms/queries";
import { Spines } from "./spines";

/** The top of the archive and of its disciplines: a title beside the five volumes. */
export function Opening({ books, current, introduction, lead, title }: { books: SiteBook[]; current?: Discipline; introduction: string; lead: React.ReactNode; title: string }) {
  const counts = Object.fromEntries(disciplineKeys.map((key) => [key, books.filter(({ disciplines }) => disciplines.includes(key)).length]));
  return (
    <section aria-labelledby="page-title" className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-20 sm:pt-48 sm:pb-24">
      <div className="container-x relative grid items-end gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className="min-w-0 self-center">
          <Reveal>{lead}</Reveal>
          <h1 id="page-title" className="mt-6 font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl xl:text-8xl">
            <RevealWords text={title} delay={0.1} />
          </h1>
          <Introduction className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal/75">{introduction}</Introduction>
        </div>
        <Reveal delay={0.15} className="flex justify-center lg:justify-end">
          <Spines counts={counts} current={current} />
        </Reveal>
      </div>
    </section>
  );
}
