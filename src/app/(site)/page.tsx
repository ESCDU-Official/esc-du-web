import { Hero } from "@/components/sections/hero";
import { Intro } from "@/components/sections/intro";
import { Activities } from "@/components/sections/activities";
import { Committee } from "@/components/sections/committee";
import { EconomicWords } from "@/components/sections/economic-words";
import { Publications } from "@/components/sections/publications";
import { Events } from "@/components/sections/events";
import { Gallery } from "@/components/sections/gallery";
import { Thread } from "@/components/journey/thread";
import { banglaFonts } from "@/lib/bangla-fonts";
import { getHomepage } from "@/lib/cms/queries";

// Events move from upcoming to past without anything being published.
export const revalidate = 3600;

export default async function HomePage() {
  const { hero, about, activities, committee, publications, events, gallery } = await getHomepage();
  return (
    <div className={`relative ${banglaFonts}`}>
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
