import { Reveal } from "@/components/motion/reveal";
import type { SiteDocument } from "@/lib/cms/queries";

/** The PDFs of an announcement or event. */
export function DocumentList({ documents }: { documents: SiteDocument[] }) {
  if (!documents.length) return null;
  return (
    <Reveal className="mt-14 max-w-[44rem]">
      <h2 lang="en" className="font-serif text-2xl tracking-tight">
        Documents
      </h2>
      <ul className="mt-4 border-t border-charcoal/15">
        {documents.map((doc) => (
          <li key={doc.href} className="border-b border-charcoal/15">
            {/* A plain link: the address redirects to private storage. */}
            <a href={doc.href} target="_blank" rel="noopener" className="flex items-baseline justify-between gap-4 py-4 hover:text-forest">
              <span>{doc.title}</span>
              <span className="shrink-0 text-sm text-charcoal/65">{["PDF", doc.size].filter(Boolean).join(", ")}</span>
            </a>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
