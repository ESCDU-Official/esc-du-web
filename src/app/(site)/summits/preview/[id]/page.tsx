import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SummitEdition } from "@/components/summits/edition";
import { getSummitOverview, getSummitPreview, isPreview } from "@/lib/cms/queries";

export const metadata: Metadata = { title: "Summit preview", robots: { index: false } };

// Only for the signed-in Super Admin, so it is never stored.
export const dynamic = "force-dynamic";

/*
 * What the editor's Preview button opens: an edition exactly as visitors will
 * see it, with the last saved draft. The Summit Overview is still shown in a
 * plain layout, until the page /summits reads it.
 */
export default async function SummitPreview({ params }: PageProps<"/summits/preview/[id]">) {
  if (!(await isPreview())) notFound();
  const { id } = await params;
  if (id === "overview") return <Overview />;
  const summit = await getSummitPreview(id);
  if (!summit) notFound();
  return <SummitEdition summit={summit} />;
}

function Frame({ children, note, title }: { children: ReactNode; note: string; title: string }) {
  return (
    <article aria-labelledby="page-title" className="border-b border-charcoal/10 pt-40 pb-24 sm:pt-48">
      <div className="container-x max-w-4xl">
        <p className="text-sm text-charcoal/70">{note}</p>
        <h1 id="page-title" className="mt-4 font-serif text-4xl break-words sm:text-5xl">
          {title}
        </h1>
        {children}
      </div>
    </article>
  );
}

function Part({ children, count, title }: { children: ReactNode; count?: number; title: string }) {
  if (count === 0) return null;
  return (
    <section className="mt-12 border-t border-charcoal/15 pt-8">
      <h2 className="font-serif text-2xl">
        {title}
        {count !== undefined && <span className="text-charcoal/70"> ({count})</span>}
      </h2>
      <div className="mt-5 space-y-5 break-words">{children}</div>
    </section>
  );
}

const Picture = ({ alt, className = "h-40", src }: { alt: string; className?: string; src: string }) => (
  // Drafts are only sent to somebody who is signed in, which the image optimizer is not.
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} loading="lazy" className={`${className} w-auto max-w-full rounded-lg object-contain`} />
);

async function Overview() {
  const overview = await getSummitOverview();
  if (!overview) notFound();
  return (
    <Frame title="Summit Overview" note="Preview of the contents, for checking. The page for visitors looks different.">
      <p className="mt-8 text-xl leading-relaxed">{overview.lead}</p>
      {overview.about && <p className="mt-6 whitespace-pre-line">{overview.about}</p>}
      {overview.photo && (
        <figure className="mt-8">
          <Picture {...overview.photo} className="h-64" />
          {overview.photoCaption && <figcaption className="mt-2 text-charcoal/70">{overview.photoCaption}</figcaption>}
        </figure>
      )}
      <Part title="Milestones" count={overview.milestones.length}>
        {overview.milestones.map(({ description, title, year }, i) => (
          <p key={i}>
            <strong className="font-medium">{[year, title].filter(Boolean).join(" · ")}</strong>
            {description && <span className="block">{description}</span>}
          </p>
        ))}
      </Part>
    </Frame>
  );
}
