import { Fragment } from "react";
import Image from "next/image";
import { ArrowUpRight, Download, FileText, Link2 } from "lucide-react";
import { Mixed, textLanguage } from "@/components/about/prose";
import { contentLanguages } from "@/content/publications";
import { resourceSubjects, resourceTypes } from "@/content/resources";
import type { SiteResource } from "@/lib/cms/queries";

/** The fragment that names an entry in its list. */
export const entryId = (slug: string) => `item-${slug}`;

export const DraftMark = () => <span className="rounded-full bg-crimson/10 px-3 py-1 font-sans text-xs font-medium text-charcoal">Draft</span>;

/** A text in its own language, with Bangla phrases marked. */
export const Text = ({ children, serif }: { children: string; serif?: boolean }) => (
  <span lang={textLanguage(children)}>
    <Mixed text={children} serif={serif} />
  </span>
);

/** The people, and then the institution, as printed. */
export function Makers({ resource: { authors, institution } }: { resource: Pick<SiteResource, "authors" | "institution"> }) {
  const all = [...authors.map(({ name }) => name), ...(institution ? [institution] : [])];
  return all.map((name, i) => (
    <Fragment key={i}>
      {i > 0 && (i === authors.length ? " · " : ", ")}
      <Text>{name}</Text>
    </Fragment>
  ));
}
export const hasMakers = ({ authors, institution }: SiteResource) => authors.length > 0 || Boolean(institution);

/** "English · Microeconomics, Trade & Industry · CC BY 4.0", without what is not known. */
export const detailsOf = ({ language, licence, subjects }: SiteResource) =>
  [language && contentLanguages[language], subjects.map((key) => resourceSubjects[key]).join(", "), licence && `Licence: ${licence}`].filter(Boolean).join(" · ");

export const typeOf = ({ type }: Pick<SiteResource, "type">) => type && resourceTypes[type];

/** What the title of an entry without a page of its own opens: the Center's PDF, or else the other website. */
export function EntryLink({ children, className = "", resource: { link, pdf } }: { children: React.ReactNode; className?: string; resource: SiteResource }) {
  if (pdf) {
    return (
      <a href={pdf.read} target="_blank" rel="noopener" className={className}>
        {children}
        <span className="sr-only">, PDF, opens in a new tab</span>
      </a>
    );
  }
  // A preview may show a draft that opens nothing yet.
  if (!link) return children;
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only">, on {link.host}, opens in a new tab</span>
    </a>
  );
}

const quiet = "relative z-10 inline-flex min-h-6 items-center gap-1.5 underline decoration-current/30 underline-offset-4 transition-colors duration-300 hover:decoration-current";

/** What there is to open besides the title: how large the PDF is, how to save it, and the source of a link. */
export function EntryFiles({ className = "", resource: { link, pdf, title } }: { className?: string; resource: SiteResource }) {
  return (
    <ul className={`flex flex-wrap content-start items-start gap-x-5 gap-y-1.5 text-sm ${className}`}>
      {pdf && (
        <>
          <li className="inline-flex min-h-6 items-center gap-1.5">
            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
            PDF{pdf.size && `, ${pdf.size}`}
          </li>
          <li>
            <a href={pdf.download} rel="nofollow" className={quiet}>
              <Download className="size-3.5 shrink-0" aria-hidden="true" />
              Download<span className="sr-only"> {title}</span>
            </a>
          </li>
        </>
      )}
      {link &&
        (pdf ? (
          <li className="min-w-0">
            <a href={link.href} target="_blank" rel="noopener noreferrer" className={quiet}>
              <span className="min-w-0 [overflow-wrap:anywhere]">{link.host}</span>
              <span className="sr-only">, the original source of {title}, opens in a new tab</span>
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </li>
        ) : (
          // The title is the link already.
          <li aria-hidden="true" className="inline-flex min-h-6 min-w-0 items-center gap-1.5">
            <span className="min-w-0 [overflow-wrap:anywhere]">{link.host}</span>
            <ArrowUpRight className="size-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </li>
        ))}
      {!pdf && !link && <li>Nothing to open yet</li>}
    </ul>
  );
}

/** The permanent address of one entry. It shows itself to a mouse on the row, and always to touch and the keyboard. */
export const Permalink = ({ resource: { slug, title }, className = "" }: { className?: string; resource: SiteResource }) => (
  <a
    href={`#${entryId(slug)}`}
    className={`z-10 inline-flex size-8 items-center justify-center rounded-full opacity-70 transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 mouse:opacity-0 mouse:group-hover:opacity-70 mouse:focus-visible:opacity-100 ${className}`}
  >
    <Link2 className="size-4" aria-hidden="true" />
    <span className="sr-only">Link to this entry: {title}</span>
  </a>
);

/** The printed cover in its own shape. Without one, a plain cover is drawn from the type and the title. */
export function ResourceCover({ preload, resource, sizes }: { preload?: boolean; resource: SiteResource; sizes: string }) {
  const { cover, title } = resource;
  const edge = "relative overflow-hidden rounded-r-lg rounded-l-[3px] shadow-[0_34px_60px_-30px_rgb(10_31_21/0.65)]";
  if (cover) {
    return (
      <div className={edge}>
        <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes={sizes} preload={preload} unoptimized={cover.unoptimized} className="block h-auto w-full bg-sage" />
      </div>
    );
  }
  return (
    <div aria-hidden="true" className={`${edge} flex aspect-[3/4] flex-col justify-between bg-[linear-gradient(155deg,#2a7a4f_0%,var(--color-forest)_35%,var(--color-night)_100%)] p-5 text-ivory ring-1 ring-ivory/10 sm:p-6`}>
      <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full opacity-[0.16]">
        {Array.from({ length: 14 }, (_, k) => (
          <line key={k} x1="0" y1={30 + k * 28} x2="300" y2={30 + k * 28} stroke="white" strokeWidth="0.5" />
        ))}
        <path d="M-10 350 C 90 320, 180 230, 310 90" stroke="#d94b50" strokeWidth="3" fill="none" />
      </svg>
      <span className="relative text-xs font-medium text-ivory/80">{typeOf(resource)}</span>
      <span className="relative">
        <span className="mb-3 block h-0.5 w-8 bg-crimson" />
        <span lang={textLanguage(title)} className="line-clamp-6 font-serif text-lg leading-snug break-words">
          <Mixed text={title} serif />
        </span>
      </span>
    </div>
  );
}
