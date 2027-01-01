import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Prose } from "@/components/about/prose";
import { Reveal } from "@/components/motion/reveal";
import { purposeKeys, purposeOf, RESOURCE_PAGE, RESOURCE_PURPOSE, RESOURCES_IN_PAGE, type ResourceSection } from "@/content/resources";
import { researchPortal, type NavLink } from "@/content/site";
import type { ResourceIntro, SiteResource } from "@/lib/cms/queries";
import { ResourceList, type Occurring } from "./resource-list";

const distinct = <T,>(values: (T | undefined)[]) => [...new Set(values)].filter((value) => value !== undefined);

/** What there is to choose from in a whole section. */
function occurringIn(list: SiteResource[]): Occurring {
  const purposes: Occurring["purposes"] = {};
  for (const { type } of list) purposes[purposeOf(type)] = (purposes[purposeOf(type)] ?? 0) + 1;
  return {
    purposes,
    languages: distinct(list.map(({ language }) => language)),
    subjects: distinct(list.flatMap(({ subjects }) => subjects)),
    types: distinct(list.map(({ type }) => type)),
    years: distinct(list.map(({ year }) => year)),
  };
}

/**
 * The search and the list of a section. A long list is only begun here, and the
 * browser fetches the rest when it is needed. A preview carries everything,
 * because drafts are never in that file.
 */
export function SectionList({ displayed, list, preview, section }: { displayed: SiteResource[]; list: SiteResource[]; preview: boolean; section: ResourceSection }) {
  const above = displayed.map(({ slug }) => slug);
  const others = list.filter(({ slug }) => !above.includes(slug));
  const whole = preview || list.length <= RESOURCES_IN_PAGE;
  const beginning = section === "study" ? purposeKeys.flatMap((key) => others.filter(({ type }) => purposeOf(type) === key).slice(0, RESOURCE_PURPOSE)) : others.slice(0, RESOURCE_PAGE);
  return <ResourceList displayed={above} first={whole ? list : beginning} occurring={occurringIn(list)} section={section} total={list.length} />;
}

/** Takes the place of the list in the preview of a page that has no entries yet. */
export function NoEntriesYet() {
  return (
    <p className="max-w-xl border-l-2 border-crimson pl-5 leading-relaxed">
      This is how the page will look. Visitors see it once the first entry is published. Until then they see the introduction, and that the page is under development.
    </p>
  );
}

/** "More about this page", as the editor wrote it. */
export function AboutPage({ intro, title = "About this page" }: { intro: Pick<ResourceIntro, "about"> | null; title?: string }) {
  if (!intro?.about) return null;
  return (
    <section aria-labelledby="about-title" className="mt-24 grid gap-x-8 gap-y-5 border-t border-charcoal/15 pt-10 lg:grid-cols-12">
      <h2 id="about-title" className="font-serif text-3xl tracking-tight lg:col-span-4">
        {title}
      </h2>
      <Prose text={intro.about} className="max-w-2xl leading-relaxed text-charcoal/80 lg:col-span-8" />
    </section>
  );
}

const elsewhere: Record<"digest" | "publications" | ResourceSection, NavLink & { about: string }> = {
  study: { label: "Study Resources", href: "/resources", about: "To learn a method, find data or choose a tool" },
  research: { label: "Research", href: "/research", about: "Research by the Center and its members" },
  library: { label: "Digital Library", href: "/digital-library", about: "Other documents of the Center" },
  publications: { label: "Publications", href: "/publications", about: "Ceteris Paribus and BSDED, volume by volume" },
  digest: { label: "Monthly Digest", href: "/monthly-digest", about: "The Center’s digest, month by month" },
};

/** What is not in this section, and where it is. */
export function Elsewhere({ lead, to }: { lead: string; to: (keyof typeof elsewhere)[] }) {
  return (
    <nav aria-labelledby="elsewhere-title" className="mt-24">
      <h2 id="elsewhere-title" className="font-serif text-3xl tracking-tight">
        {lead}
      </h2>
      <ul className="mt-8 grid border-t border-charcoal/15 sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-4 lg:gap-x-8">
        {to.map((key) => {
          const { about, href, label } = elsewhere[key];
          return (
            <li key={key} className="group relative border-b border-charcoal/15 py-5">
              <Link href={href} className="font-serif text-xl tracking-tight transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest">
                {label}
              </Link>
              <p className="mt-1 text-sm leading-relaxed text-charcoal/70">{about}</p>
            </li>
          );
        })}
        <li className="group relative border-b border-charcoal/15 py-5">
          <a
            href={researchPortal.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-serif text-xl tracking-tight transition-colors duration-300 after:absolute after:inset-0 group-hover:text-forest"
          >
            {researchPortal.label}
            <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="mt-1 text-sm leading-relaxed text-charcoal/70">Another website, for researchers</p>
        </li>
      </ul>
    </nav>
  );
}

/** The introduction under a page's title. */
export const Introduction = ({ children, className }: { children: string; className: string }) => (
  <Reveal delay={0.16}>
    <Prose text={children} className={className} />
  </Reveal>
);
