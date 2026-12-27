import Image from "next/image";
import { ImageCaption } from "@/components/announcements/article-body";
import { Reveal } from "@/components/motion/reveal";
import type { AboutPhoto } from "@/lib/cms/queries";

/** A titled part of the page: the title on the left, which stays in view beside long content, and the content on the right. */
export function AboutSection({
  aside,
  children,
  id,
  title,
}: {
  /** Under the title, on large screens only. Decorative. */
  aside?: React.ReactNode;
  children: React.ReactNode;
  id: string;
  title: string;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-x-8 gap-y-8 py-16 sm:py-20 lg:grid-cols-12 lg:py-24">
      <div className="lg:col-span-4">
        <Reveal className="lg:sticky lg:top-32">
          <h2 id={id} className="max-w-xs font-serif text-4xl leading-[1.08] tracking-tight text-balance sm:text-5xl">
            {title}
          </h2>
          {aside}
        </Reveal>
      </div>
      <div className="min-w-0 lg:col-span-8 xl:col-span-7 xl:col-start-6">{children}</div>
    </section>
  );
}

/**
 * The width of a picture shown whole: never wider than its place or its file,
 * and no taller than the given height. Known before the picture arrives, so
 * the page does not move when it does.
 */
export const widthWithin = ({ height, width }: { height: number; width: number }, tallest: string) =>
  `min(100%, ${width}px, calc(${tallest} * ${(width / height).toFixed(4)}))`;

/** A photograph in its own shape. */
export function WholePhoto({ className = "", photo }: { className?: string; photo: AboutPhoto }) {
  return (
    <Reveal as="figure" className={className}>
      <Image
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        unoptimized={photo.unoptimized}
        sizes="(min-width: 1280px) 48rem, (min-width: 1024px) 62vw, 94vw"
        style={{ width: widthWithin(photo, "75vh") }}
        className="h-auto rounded-2xl bg-sage"
      />
      <ImageCaption caption={photo.caption} credit={photo.credit} className="text-charcoal/65" />
    </Reveal>
  );
}

/** Items one under the other, each with a title on the left and what is said about it on the right. */
export function Rows({ children }: { children: React.ReactNode }) {
  return <ul className="border-t border-charcoal/15">{children}</ul>;
}

export function Row({ children, title }: { children?: React.ReactNode; title: React.ReactNode }) {
  return (
    <Reveal as="li" y={16} className="grid gap-x-8 gap-y-2 border-b border-charcoal/15 py-6 last:border-b-0 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {title}
      {children}
    </Reveal>
  );
}
