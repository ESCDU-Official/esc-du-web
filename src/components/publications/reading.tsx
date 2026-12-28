import { ArrowUpRight, BookOpen, Download } from "lucide-react";
import type { IssueSummary } from "@/lib/cms/queries";

const shape =
  "inline-flex max-w-full items-center gap-3 rounded-full border px-6 py-3.5 text-sm font-medium tracking-wide transition-colors duration-300";
const looks = {
  dark: {
    solid: `${shape} border-ivory bg-ivory text-forest-deep hover:border-mint hover:bg-mint`,
    line: `${shape} border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory hover:text-forest-deep`,
  },
  light: {
    solid: `${shape} border-forest bg-forest text-ivory hover:border-forest-deep hover:bg-forest-deep`,
    line: `${shape} border-charcoal/45 text-charcoal hover:border-forest hover:text-forest`,
  },
};

/**
 * How to read an issue, on a `dark` or a `light` part of a page. These are plain links: nothing is loaded until one is
 * followed, and the PDF opens in the reader of the visitor's own browser.
 */
export function ReadingActions({ issue: { link, pdf, title }, on = "dark" }: { issue: Pick<IssueSummary, "link" | "pdf" | "title">; on?: keyof typeof looks }) {
  const { line, solid } = looks[on];
  if (!pdf && !link) return <p className="border-l-2 border-crimson pl-5 text-ivory/80">Not available online yet.</p>;
  return (
    <ul className="flex flex-wrap gap-3">
      {pdf && (
        <>
          <li className="max-w-full">
            <a href={pdf.read} target="_blank" rel="noopener" className={solid}>
              <BookOpen className="size-4 shrink-0" aria-hidden="true" />
              <span>
                Read the PDF
                <span className="sr-only">
                  {" "}
                  of {title}, opens in a new tab
                </span>
              </span>
            </a>
          </li>
          <li className="max-w-full">
            <a href={pdf.download} rel="nofollow" className={line}>
              <Download className="size-4 shrink-0" aria-hidden="true" />
              <span>Download{pdf.size && ` (${pdf.size})`}</span>
            </a>
          </li>
        </>
      )}
      {link && (
        <li className="max-w-full">
          <a href={link.href} target="_blank" rel="noopener noreferrer" className={pdf ? line : solid}>
            <span className="min-w-0 break-words">
              Read on {link.host}
              <span className="sr-only">, another website, opens in a new tab</span>
            </span>
            <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
          </a>
        </li>
      )}
    </ul>
  );
}

/** One line for lists: "PDF, 4.2 MB · drive.google.com". */
export const readingNote = ({ link, pdf }: Pick<IssueSummary, "link" | "pdf">) =>
  [pdf && ["PDF", pdf.size].filter(Boolean).join(", "), link?.host].filter(Boolean).join(" · ") || "Not available online yet";
