import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { SummitOverview } from "@/components/summits/overview";
import { pageIntros, site, summitLinks } from "@/content/site";
import { getSummitOverview, getSummits } from "@/lib/cms/queries";
import { shareImages } from "@/lib/cms/share";

const intro = pageIntros.summits;

// Refreshed when something is published. The hourly refresh follows the dates of the Summits.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { description = intro.description, image, title = intro.title } = (await getSummitOverview())?.seo ?? {};
  const share = shareImages(image);
  return { title, description, ...(image && { openGraph: { ...share.openGraph, type: "website", title, description }, twitter: share.twitter }) };
}

/** For search engines: that the Summits are a series. Each edition describes itself on its own page. */
const structuredData = (description: string) =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "EventSeries",
    name: intro.title,
    description,
    organizer: { "@type": "Organization", name: `${site.name}, ${site.university}` },
  }).replace(/</g, "\\u003c");

export default async function SummitsPage() {
  const [series, { builtAt, editions }] = await Promise.all([getSummitOverview(), getSummits()]);
  // Until the CMS has something to say about the Summits, the page stays as it was.
  if (!series && editions.every(({ note }) => note)) return <PagePlaceholder {...intro} links={summitLinks} linksLabel="Summit editions" />;
  return (
    <>
      {!series?.preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(series?.lead || intro.description) }} />}
      <SummitOverview builtAt={builtAt} editions={editions} series={series} />
    </>
  );
}
