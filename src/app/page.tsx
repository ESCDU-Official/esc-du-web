import { Hero } from "@/components/sections/hero";
import { Intro } from "@/components/sections/intro";
import { Activities } from "@/components/sections/activities";
import { Committee } from "@/components/sections/committee";
import { EconomicWords } from "@/components/sections/economic-words";
import { Publications } from "@/components/sections/publications";
import { Events } from "@/components/sections/events";
import { Gallery } from "@/components/sections/gallery";
import { Thread } from "@/components/journey/thread";

export default function HomePage() {
  return (
    <div className="relative">
      <Hero />
      <Intro />
      <Activities />
      <Committee />
      <EconomicWords />
      <Publications />
      <Events />
      <Gallery />
      {/* The travelling thread that connects every section (see Thread). */}
      <Thread />
    </div>
  );
}
