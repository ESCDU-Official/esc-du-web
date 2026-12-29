import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { SummitEdition } from "@/components/summits/edition";
import { datesOf } from "@/content/summits";
import { pageIntros, site } from "@/content/site";
import { getMovedSummit, getSummit, type SummitPage } from "@/lib/cms/queries";
import { shareImages } from "@/lib/cms/share";

type Props = PageProps<"/summits/[year]">;

/** Addresses that existed before the CMS. Each keeps its note until that edition is published, so that it never leads nowhere. */
const announced = new Map([
  ["2020", { intro: pageIntros.summit2020, title: "3rd Bangladesh Economics Summit, 2020" }],
  ["2022", { intro: pageIntros.summit2022, title: "4th Bangladesh Economics Summit, 2022" }],
  ["2024", { intro: pageIntros.summit2024, title: "5th Bangladesh Economics Summit, 2024" }],
]);

// Those are built ahead, every other one on its first visit. The hourly refresh follows the Summit's dates.
export const generateStaticParams = () => [...announced.keys()].map((year) => ({ year }));
export const revalidate = 3600;

async function find({ params }: Props) {
  const { year } = await params;
  // Anything else cannot be an edition, so the database is not asked.
  if (!/^\d{4}$/.test(year)) return { year };
  const summit = await getSummit(year);
  if (summit) return { summit, year };
  // The year was corrected. Not a permanent redirect: browsers would keep it
  // even after the edition that really has this address is added.
  const moved = await getMovedSummit(year);
  if (moved) redirect(`/summits/${moved}`);
  return { year };
}

/** What is known, in one line, for an edition without an introduction. */
const inBrief = ({ dateLabel, theme, title, venues, year }: SummitPage) =>
  [`${title}${year ? `, ${year}` : ""}${theme ? `: ${theme}` : ""}`, dateLabel, venues[0]?.name].filter(Boolean).join(". ") + ".";

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { summit, year } = await find(props);
  if (!summit) {
    const old = announced.get(year);
    return old ? { title: old.title, description: old.intro.description } : { title: "Page not found", robots: { index: false } };
  }
  const { description = inBrief(summit), image, title } = summit.seo;
  const share = shareImages(image);
  return {
    title,
    description,
    alternates: { canonical: summit.href },
    openGraph: { ...share.openGraph, type: "website", title, description, locale: summit.language === "bn" ? "bn_BD" : "en_US" },
    twitter: share.twitter,
  };
}

const modes: Record<string, string> = { "In person": "OfflineEventAttendanceMode", Online: "OnlineEventAttendanceMode", "In person and online": "MixedEventAttendanceMode" };

/**
 * For search engines, and only with what the CMS knows. An event needs a day,
 * so an edition without one says nothing here. Addresses are left out: they
 * must be complete, and the website has no final one yet.
 */
function structuredData({ dates, format, language, phase, seo, theme, title, venues, year }: SummitPage) {
  const known = datesOf(dates);
  if (!known) return null;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${title}, ${year}`,
    alternateName: theme,
    description: seo.description,
    startDate: known.firstDay,
    endDate: dates.endDate ? known.lastDay : undefined,
    eventStatus: `https://schema.org/${phase === "cancelled" ? "EventCancelled" : phase === "postponed" ? "EventPostponed" : "EventScheduled"}`,
    eventAttendanceMode: format && `https://schema.org/${modes[format]}`,
    location: venues.length ? venues.map(({ address, name }) => ({ "@type": "Place", name, address })) : undefined,
    inLanguage: language,
    superEvent: { "@type": "EventSeries", name: "Bangladesh Economics Summit" },
    organizer: { "@type": "Organization", name: `${site.name}, ${site.university}` },
  }).replace(/</g, "\\u003c");
}

export default async function SummitYearPage(props: Props) {
  const { summit, year } = await find(props);
  if (!summit) {
    const old = announced.get(year);
    if (!old) notFound();
    return <PagePlaceholder {...old.intro} back={{ label: "All summits", href: "/summits" }} />;
  }
  const data = !summit.preview && structuredData(summit);
  return (
    <>
      {data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />}
      <SummitEdition summit={summit} />
    </>
  );
}
