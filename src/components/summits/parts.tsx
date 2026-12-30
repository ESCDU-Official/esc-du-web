import Image from "next/image";
import { ArrowUpRight, FileText, Plus } from "lucide-react";
import { Mixed, textLanguage } from "@/components/about/prose";
import { isStopped, type SummitPhase } from "@/content/summits";
import type { SiteDocument, SummitPerson } from "@/lib/cms/queries";

/** A text in its own language, whatever the page around it is in. */
export function Words({ as: Tag = "span", className, serif, text }: { as?: "dd" | "h3" | "h4" | "p" | "span"; className?: string; serif?: boolean; text: string }) {
  return (
    <Tag lang={textLanguage(text)} className={className}>
      <Mixed text={text} serif={serif} />
    </Tag>
  );
}

const grounds = {
  ivory: "",
  sage: "bg-atmosphere-sage",
  paper: "bg-[#fbfaf6]",
  dark: "summit-dark bg-atmosphere-dark text-ivory",
};

/** A part of the page, with its title across the top and what it holds in a few words. */
export function Part({ children, ground = "ivory", id, note, title }: { children: React.ReactNode; ground?: keyof typeof grounds; id: string; note?: string; title: string }) {
  return (
    <section id={id} data-ground={ground} aria-labelledby={`${id}-title`} className={`summit-part py-20 sm:py-28 ${grounds[ground]}`}>
      <div className="container-x">
        <header className="summit-part-head">
          <h2 id={`${id}-title`} className="font-serif text-[clamp(min(2.5rem,12.5vw),6vw,5rem)] leading-none font-light tracking-[-0.03em]">
            {title}
          </h2>
          {note && <p className={`text-sm ${ground === "dark" ? "text-ivory/80" : "text-charcoal/75"}`}>{note}</p>}
        </header>
        {children}
      </div>
    </section>
  );
}

/**
 * A small portrait of a known width, framed like the large ones. A page can name
 * people hundreds of times, so it offers the browser two sizes and not sixteen.
 */
export function Face({ image: { position, spread = 1, src, unoptimized }, size }: { image: NonNullable<SummitPerson["image"]>; size: number }) {
  const wide = Math.ceil(size * spread);
  return (
    <span className="summit-face" style={{ width: size }}>
      <Image src={src} alt="" width={wide} height={Math.ceil(wide * 1.25)} unoptimized={unoptimized} style={{ objectPosition: position }} />
    </span>
  );
}

/** Opens and closes with the browser's own means, so it also works without JavaScript. */
export const Sign = () => (
  <span aria-hidden="true" className="summit-sign">
    <Plus className="size-4" />
  </span>
);

const quiet = "inline-flex items-start gap-2 py-1 text-sm font-medium text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest";

export function OtherSite({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={quiet}>
      <span className="min-w-0 break-words">
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </span>
      <ArrowUpRight className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}

/** PDFs that belong to a session or a competition. The address checks access again on every click. */
export function Files({ documents }: { documents: SiteDocument[] }) {
  if (!documents.length) return null;
  return (
    <ul className="space-y-1">
      {documents.map(({ href, size, title }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener" className={quiet}>
            <FileText className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              <Words text={title} /> <span className="font-normal text-charcoal/75">({["PDF", size].filter(Boolean).join(", ")})</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Dates that were called off are said to be past plans. */
export const announcedDates = (dateLabel: string | undefined, phase: SummitPhase) => dateLabel && (isStopped(phase) ? `Announced for ${dateLabel}` : dateLabel);

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
