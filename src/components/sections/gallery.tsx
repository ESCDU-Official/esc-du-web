import Image from "next/image";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { SectionEdge } from "@/components/motion/section-edge";
import { Carousel } from "@/components/ui/carousel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { HomepageContent } from "@/content/site";

/** Asymmetric rhythm of frame widths (applied in order, repeating). */
const widths = [
  "w-[84vw] sm:w-[34rem] lg:w-[46vw]",
  "w-[64vw] sm:w-[22rem] lg:w-[26vw]",
  "w-[76vw] sm:w-[28rem] lg:w-[36vw]",
  "w-[64vw] sm:w-[20rem] lg:w-[24vw]",
  "w-[84vw] sm:w-[34rem] lg:w-[42vw]",
  "w-[70vw] sm:w-[24rem] lg:w-[30vw]",
];

export function Gallery({ description, photos }: HomepageContent["gallery"]) {
  return (
    <section
      id="gallery"
      data-thread="dark"
      aria-labelledby="gallery-title"
      className="grain relative overflow-x-clip bg-[linear-gradient(180deg,var(--color-charcoal)_0%,var(--color-night)_100%)] py-24 text-ivory sm:py-32 lg:py-40"
    >
      <SectionEdge fill="#191e1b" />
      {/* Drifting outlined title behind the frames */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[42%] overflow-hidden">
        <div className="motion-decor flex w-max animate-marquee-slow">
          {[0, 1].map((k) => (
            <span
              key={k}
              className="text-outline shrink-0 pr-[6vw] font-serif text-[clamp(7rem,18vw,18rem)] leading-none text-ivory/[0.07] italic"
            >
              Memory Lane — Memory Lane —
            </span>
          ))}
        </div>
      </div>

      <div className="container-x relative flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          underline={false}
          id="gallery-title"
          index="06"
          eyebrow="Memory Lane"
          title="Moments from"
          accent="the Center."
          description={description}
          tone="light"
        />
        <Reveal delay={0.2} className="shrink-0">
          <ButtonLink href="/gallery" variant="ghost">
            Visit the Gallery
          </ButtonLink>
        </Reveal>
      </div>

      <div className="relative mt-14 lg:mt-20">
        <Carousel label="Gallery photographs" tone="dark" slideClassName="" gap="gap-3 sm:gap-5">
          {photos.map((item, i) => (
            <figure
              key={i}
              className={`group/g relative h-[58vh] max-h-[44rem] min-h-[20rem] overflow-hidden rounded-[1.25rem] ${widths[i % widths.length]} ${i % 2 ? "lg:mt-[8vh] lg:h-[54vh]" : "lg:h-[66vh]"}`}
            >
              <ImageReveal className="absolute inset-0 overflow-hidden" delay={(i % 3) * 0.12} from={i % 2 ? "left" : "bottom"}>
                <Image
                  src={item.src}
                  alt={item.alt}
                  unoptimized={item.unoptimized}
                  fill
                  draggable={false}
                  sizes="(min-width: 1024px) 46vw, (min-width: 640px) 34rem, 84vw"
                  className="object-cover transition-transform duration-[1.6s] ease-editorial group-hover/g:scale-[1.06]"
                />
              </ImageReveal>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/75 via-night/0 to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 sm:p-6">
                <span>
                  <span className="block font-sans text-[0.65rem] tracking-[0.22em] text-ivory/55 uppercase">
                    {String(i + 1).padStart(2, "0")}
                    {item.year && ` · ${item.year}`}
                  </span>
                  {item.caption && (
                    <span className="mt-1 block font-serif text-2xl italic transition-transform duration-700 ease-editorial group-hover/g:-translate-y-1 sm:text-3xl">
                      {item.caption}
                    </span>
                  )}
                </span>
              </figcaption>
            </figure>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
