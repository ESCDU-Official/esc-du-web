import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { Reveal } from "@/components/motion/reveal";
import { pageIntros } from "@/content/site";
import { getArchive } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

const intro = pageIntros.hallOfFame;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Hall of Fame",
  description: intro.description,
  ...(await pageTags("/hall-of-fame")),
});

/** The sessions as a list. Each opens on a page of its own, so no photograph is loaded here. */
export default async function HallOfFamePage() {
  const { former } = await getArchive();
  if (!former.length) return <PagePlaceholder {...intro} />;
  return (
    <PagePlaceholder {...intro}>
      <ol className="mt-16 border-t border-charcoal/15" aria-label="Past executive committees, the latest first">
        {former.map(({ address, first, size, title }) => (
          <Reveal as="li" key={address} y={16} className="group relative border-b border-charcoal/15">
            <div className="grid items-baseline gap-x-8 gap-y-3 py-8 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto]">
              <h2
                lang={languageOf(title)}
                className="font-serif text-4xl tracking-tight break-words tabular-nums transition-[color,translate] duration-500 ease-editorial group-hover:translate-x-1 group-hover:text-forest sm:text-5xl"
              >
                <Link href={`/hall-of-fame/${address}`} className="after:absolute after:inset-0">
                  {title}
                </Link>
              </h2>
              <div className="min-w-0 text-sm text-charcoal/65">
                <ul className="space-y-1">
                  {first.map(({ name, position }, i) => (
                    <li key={i} className="break-words">
                      <span lang={languageOf(name)} className="font-medium text-charcoal">
                        {name}
                      </span>
                      {position && <span lang={languageOf(position)}>, {position}</span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-2">{size === 1 ? "1 member" : `${size} members`}</p>
              </div>
              <ArrowUpRight
                className="hidden size-5 text-charcoal/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:block"
                aria-hidden="true"
              />
            </div>
          </Reveal>
        ))}
      </ol>
    </PagePlaceholder>
  );
}
