import { ExternalLink, FileText, NotebookText, Play } from "lucide-react";
import { digestEditions } from "@/content/digest";
import { months } from "@/content/publications";
import type { EditionSummary } from "@/lib/cms/queries";

/** "March 2022", in the language of the website. */
export const monthOf = ({ month, year }: Pick<EditionSummary, "month" | "year">) => `${months[month - 1]} ${year}`;

/** What an edition is called beside its month: a title of its own, or its type. */
export const nameWithinMonth = ({ edition, named, title }: Pick<EditionSummary, "edition" | "named" | "title">) =>
  named ? title : edition === "general" ? "Monthly Digest" : `${digestEditions[edition].label} edition`;

export const DraftMark = () => <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>;

/** What there is to watch and read, in one quiet line. */
export function Contents({ edition: { articles, link, pdf, video } }: { edition: Pick<EditionSummary, "articles" | "link" | "pdf" | "video"> }) {
  const items = [
    { icon: Play, text: video && "Video" },
    { icon: FileText, text: pdf !== undefined && ["PDF", pdf].filter(Boolean).join(", ") },
    { icon: NotebookText, text: articles > 0 && (articles === 1 ? "1 article" : `${articles} articles`) },
    { icon: ExternalLink, text: link && `On ${link}` },
  ].filter(({ text }) => text);
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-charcoal/70">
      {items.map(({ icon: Icon, text }) => (
        <li key={String(text)} className="flex min-w-0 items-center gap-1.5">
          <Icon className="size-3.5 shrink-0 text-forest" aria-hidden="true" />
          <span className="min-w-0 break-words">{text}</span>
        </li>
      ))}
    </ul>
  );
}
