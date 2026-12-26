import { UserRound } from "lucide-react";
import { Portrait } from "@/components/committee/portrait";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { SectionEdge } from "@/components/motion/section-edge";
import { ScrollRise } from "@/components/motion/scroll-rise";
import { Carousel } from "@/components/ui/carousel";
import { Signal } from "@/components/ui/signal";
import { SectionHeading } from "@/components/ui/section-heading";
import { committeeHref, type CommitteeMember, type HomepageContent } from "@/content/site";
import { languageOf } from "@/lib/committee";

/** Only for the sample members. Real ones without a photograph get the fallback in Portrait. */
function PlaceholderPortrait({ index }: { index: number }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(160deg,#eef0ea,#dfe4dc)] text-charcoal/35">
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_12px,rgb(25_30_27/0.035)_12px_13px)]" />
      <UserRound className="relative size-14 stroke-1" aria-hidden="true" />
      <span className="absolute top-4 left-4 font-serif text-sm text-charcoal/40">
        {String(index + 1).padStart(2, "0")}
      </span>
    </div>
  );
}

function MemberCard({ member, index, sample }: { member: CommitteeMember; index: number; sample?: boolean }) {
  return (
    <article className="signal-host group/card">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] shadow-[0_20px_40px_-28px_rgb(25_30_27/0.5)] transition-[transform,box-shadow] duration-700 ease-editorial motion-safe:group-hover/card:-translate-y-2 group-hover/card:shadow-[0_40px_60px_-30px_rgb(15_61_39/0.55)]">
        <div className="absolute inset-0 transition-transform duration-[1.2s] ease-editorial motion-safe:group-hover/card:scale-[1.05]">
          {sample ? <PlaceholderPortrait index={index} /> : <Portrait image={member.image} sizes={(k) => `(min-width: 640px) ${20 * k}rem, ${75 * k}vw`} />}
        </div>
        <Signal className="absolute top-4 right-4 h-5 w-16 text-forest/55" />
        {/* ink line */}
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-[linear-gradient(90deg,var(--color-forest),var(--color-crimson))] transition-transform duration-700 ease-editorial group-hover/card:scale-x-100"
        />
      </div>
      <div className="mt-5">
        <h3 lang={languageOf(member.name)} className="font-serif text-2xl tracking-tight break-words">
          {member.name}
        </h3>
        {member.role && (
          <p lang={languageOf(member.role)} className="mt-1 text-sm break-words text-forest">
            {member.role}
          </p>
        )}
        <p lang={languageOf(member.session)} className="mt-1 text-xs text-charcoal/50">
          {member.session}
        </p>
      </div>
    </article>
  );
}

export function Committee({ description, members, sample }: HomepageContent["committee"]) {
  return (
    <section
      id="committee"
      data-thread="light"
      aria-labelledby="committee-title"
      className="bg-atmosphere-light relative overflow-x-clip py-24 sm:py-32 lg:py-40"
    >
      <SectionEdge fill="#fbfaf6" />
      <div className="container-x flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          id="committee-title"
          index="03"
          ripple
          eyebrow="Executive Committee"
          title="The people behind the"
          accent="Center."
          description={description}
        />
        <Reveal delay={0.2} className="shrink-0">
          <ButtonLink href={committeeHref} variant="outline">
            View All Committee Members
          </ButtonLink>
        </Reveal>
      </div>

      <ScrollRise className="mt-14 lg:mt-20">
        <Carousel label="Executive committee members" slideClassName="w-[72vw] sm:w-[19rem] lg:w-[20rem]">
          {members.map((m, i) => (
            <MemberCard key={i} member={m} index={i} sample={sample} />
          ))}
        </Carousel>
      </ScrollRise>
    </section>
  );
}
