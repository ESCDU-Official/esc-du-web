import type { Metadata } from "next";
import Link from "next/link";
import { CommitteeDirectory } from "@/components/committee/directory";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { Reveal } from "@/components/motion/reveal";
import { pageIntros } from "@/content/site";
import { getArchive, getCurrentCommittee } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

const intro = pageIntros.executiveCommittee;
const SHOWN = 4;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Executive Committee",
  description: intro.description,
  ...(await pageTags("/executive-committee")),
});

export default async function ExecutiveCommitteePage() {
  const [committee, { former }] = await Promise.all([getCurrentCommittee(), getArchive()]);
  if (!committee) return <PagePlaceholder {...intro} />;
  return (
    <PagePlaceholder {...intro}>
      <Reveal delay={0.2} className="mt-16 border-t border-charcoal/15 pt-8 pb-12">
        <p className="text-xs font-medium tracking-[0.18em] text-charcoal/65 uppercase">Current session</p>
        <p lang={languageOf(committee.title)} className="mt-3 font-serif text-5xl tracking-tight break-words text-forest tabular-nums sm:text-6xl">
          {committee.title}
        </p>
        {committee.draft && (
          <p className="mt-4">
            <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>
          </p>
        )}
      </Reveal>
      <CommitteeDirectory committee={committee} />

      {former.length > 0 && (
        <Reveal className="mt-20 grid gap-6 border-t border-charcoal/15 pt-10 lg:grid-cols-12">
          <h2 className="font-serif text-3xl tracking-tight lg:col-span-4">Earlier committees</h2>
          <div className="lg:col-span-8">
            <ul className="flex flex-wrap gap-x-8 gap-y-3 font-serif text-2xl text-charcoal/75 tabular-nums">
              {former.slice(0, SHOWN).map(({ address, title }) => (
                <li key={address} lang={languageOf(title)}>
                  <Link href={`/hall-of-fame/${address}`} className="transition-colors duration-300 hover:text-forest">
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6">
              <Link href="/hall-of-fame" className="font-medium text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest">
                Visit the Hall of Fame
              </Link>
            </p>
          </div>
        </Reveal>
      )}
    </PagePlaceholder>
  );
}
