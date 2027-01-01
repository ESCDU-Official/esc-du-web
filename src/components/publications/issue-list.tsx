import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import type { IssueSummary } from "@/lib/cms/queries";
import { languageOf } from "@/lib/committee";
import { SmallCover } from "./cover";
import { readingNote } from "./reading";

export const DraftMark = () => <span className="rounded-full bg-crimson/10 px-3 py-1 font-sans text-xs font-medium text-charcoal">Draft</span>;

/** The archive of a series as an index, the latest volume first. */
export function IssueList({ issues, label }: { issues: IssueSummary[]; label: string }) {
  return (
    <ol className="border-t border-charcoal/15" aria-label={label}>
      {issues.map((issue) => (
        <Reveal as="li" key={issue.id} y={16} className="group relative border-b border-charcoal/15">
          <div className="grid grid-cols-[min(4rem,23%)_minmax(0,1fr)] items-start gap-x-6 gap-y-1 py-7 sm:grid-cols-[5rem_minmax(0,1fr)_minmax(0,12rem)] sm:gap-x-10">
            <SmallCover cover={issue.cover} className="w-full sm:w-20" />
            <div className="min-w-0">
              <h3 className="font-serif text-3xl tracking-tight tabular-nums transition-colors duration-300 group-hover:text-forest">
                <Link href={issue.href} className="after:absolute after:inset-0">
                  Volume {issue.volume}
                </Link>
              </h3>
              {issue.theme && (
                <p lang={languageOf(issue.theme)} className="mt-1 font-serif text-lg leading-snug break-words italic [&:lang(bn)]:not-italic">
                  {issue.theme}
                </p>
              )}
              {issue.summary && (
                <p lang={languageOf(issue.summary)} className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed break-words text-charcoal/70">
                  {issue.summary}
                </p>
              )}
              {issue.draft && (
                <p className="mt-3">
                  <DraftMark />
                </p>
              )}
            </div>
            <div className="col-start-2 mt-3 min-w-0 text-sm text-charcoal/65 sm:col-start-3 sm:mt-2 sm:text-right">
              {issue.date && <p className="font-medium text-charcoal">{issue.date}</p>}
              <p className="mt-1 break-words">{readingNote(issue)}</p>
            </div>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
