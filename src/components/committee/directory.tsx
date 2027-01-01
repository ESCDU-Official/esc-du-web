import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { widthWithin } from "@/components/about/section";
import { ImageCaption } from "@/components/announcements/article-body";
import { Portrait } from "@/components/committee/portrait";
import { Reveal } from "@/components/motion/reveal";
import type { SiteCommittee, SiteMember } from "@/lib/cms/queries";
import { languageOf } from "@/lib/committee";

/** The name, the position and what else is public about a member. */
export function Person({ member: { detail, name, position, profile } }: { member: SiteMember }) {
  const linkedIn = profile && /^https:\/\/([\w-]+\.)?linkedin\.com\//i.test(profile);
  return (
    <>
      <h3 lang={languageOf(name)} className="font-serif text-xl leading-snug tracking-tight break-words sm:text-2xl">
        {name}
      </h3>
      {position && (
        <p lang={languageOf(position)} className="mt-1 text-sm break-words text-forest">
          {position}
        </p>
      )}
      {detail && (
        <p lang={languageOf(detail)} className="mt-1 text-xs break-words text-charcoal/65">
          {detail}
        </p>
      )}
      {profile && (
        <a
          href={profile}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${name}: ${linkedIn ? "LinkedIn" : "profile"} (opens in a new tab)`}
          className="mt-1 inline-flex items-center gap-1 py-1 text-xs font-medium text-charcoal/75 underline decoration-charcoal/25 underline-offset-4 transition-colors duration-300 hover:text-forest"
        >
          {linkedIn ? "LinkedIn" : "Profile"}
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
      )}
    </>
  );
}

/** Everyone in the committee, in the order set in the CMS. Without any portraits it becomes a plain list of names. */
function Members({ archive, members }: { archive?: boolean; members: SiteMember[] }) {
  if (!members.some((member) => member.image)) {
    return (
      <ol className="mt-8 grid gap-x-14 border-t border-charcoal/15 sm:grid-cols-2">
        {members.map((member, i) => (
          <Reveal as="li" key={i} y={16} className="border-b border-charcoal/15 py-5">
            <Person member={member} />
          </Reveal>
        ))}
      </ol>
    );
  }
  return (
    <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-14 lg:grid-cols-4">
      {members.map((member, i) => (
        <Reveal as="li" key={i} delay={(i % 4) * 0.06} className="group/card min-w-0">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem]">
            <div className="absolute inset-0 transition-transform duration-[1.2s] ease-editorial motion-safe:group-focus-within/card:scale-[1.04] motion-safe:group-hover/card:scale-[1.04]">
              <Portrait archive={archive} image={member.image} sizes={(k) => `(min-width: 1024px) ${20 * k}rem, (min-width: 640px) ${31 * k}vw, ${46 * k}vw`} />
            </div>
          </div>
          <div className="mt-4">
            <Person member={member} />
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

/** One committee: its introduction, its photograph and its members. */
export function CommitteeDirectory({
  archive,
  committee: { introduction, members, photo },
}: {
  /** Portraits in grey until they are pointed at, as in the Hall of Fame. */
  archive?: boolean;
  committee: SiteCommittee;
}) {
  return (
    <>
      {introduction && (
        <Reveal>
          <p lang={languageOf(introduction)} className="max-w-3xl text-lg leading-relaxed whitespace-pre-line text-charcoal/75">
            {introduction}
          </p>
        </Reveal>
      )}
      {photo && (
        <Reveal as="figure" className="mt-12 first:mt-0">
          <Image
            src={photo.src}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            unoptimized={photo.unoptimized}
            sizes="(min-width: 1440px) 84rem, 94vw"
            style={{ width: widthWithin(photo, "80vh") }}
            className="h-auto rounded-2xl bg-sage"
          />
          <ImageCaption credit={photo.credit} />
        </Reveal>
      )}
      <section aria-labelledby="members" className="mt-14 first:mt-0">
        <h2 id="members" className="flex items-baseline gap-3 font-serif text-3xl tracking-tight sm:text-4xl">
          Members
          <span className="font-sans text-sm tracking-normal text-charcoal/65 tabular-nums">{members.length}</span>
        </h2>
        <Members archive={archive} members={members} />
      </section>
    </>
  );
}
