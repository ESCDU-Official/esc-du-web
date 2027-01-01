import type { Metadata } from "next";
import { Hero } from "@/components/sections/hero";
import { Intro } from "@/components/sections/intro";
import { Activities } from "@/components/sections/activities";
import { Committee } from "@/components/sections/committee";
import { EconomicWords } from "@/components/sections/economic-words";
import { Publications } from "@/components/sections/publications";
import { Events } from "@/components/sections/events";
import { Gallery } from "@/components/sections/gallery";
import { Thread } from "@/components/journey/thread";
import { brand, site } from "@/content/site";
import { banglaFonts } from "@/lib/bangla-fonts";
import { getHomepage, getSiteSettings } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { absolute, siteUrl } from "@/lib/site-url";
import { jsonLd } from "@/lib/structured-data";

// Events move from upcoming to past without anything being published.
export const revalidate = 3600;

export const generateMetadata = async (): Promise<Metadata> => pageTags("/");

/** For search engines: who this website belongs to. Contact details only once they are published. */
async function structuredData() {
  const { address, email, phone, published, socials } = await getSiteSettings();
  return jsonLd({
    "@type": "EducationalOrganization",
    name: site.name,
    alternateName: site.shortName,
    url: siteUrl,
    logo: absolute(brand.mark.src),
    foundingDate: String(site.established),
    parentOrganization: { "@type": "CollegeOrUniversity", name: site.university },
    ...(published && { address: address || undefined, email: email || undefined, telephone: phone, sameAs: socials.length ? socials.map(({ href }) => href) : undefined }),
  });
}

export default async function HomePage() {
  const [{ hero, about, activities, committee, publications, events, gallery }, data] = await Promise.all([getHomepage(), structuredData()]);
  return (
    <div className={`relative ${banglaFonts}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />
      <Hero {...hero} />
      <Intro {...about} />
      <Activities {...activities} />
      <Committee {...committee} />
      <EconomicWords />
      <Publications {...publications} />
      <Events {...events} />
      <Gallery {...gallery} />
      {/* The travelling thread that connects every section (see Thread). */}
      <Thread />
    </div>
  );
}
