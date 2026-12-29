import { ArrowUpRight, X } from "lucide-react";
import { Prose, textLanguage } from "@/components/about/prose";
import { Portrait } from "@/components/committee/portrait";
import type { SummitPage, SummitPerson } from "@/lib/cms/queries";
import { Face, plural, Words } from "./parts";
import { personAddress, SessionLink } from "./programme";
import { Rest } from "./rest";

/** Where somebody took part, from the programme and the juries. */
type Part = { role: string; href: string; id: string; title: string; when?: string; competition?: boolean };
type Known = SummitPerson & { parts: Part[]; roles: string[] };

export function peopleOf({ competitions, people, programme }: SummitPage): Known[] {
  const parts = new Map<string, Part[]>();
  const add = (person: string, part: Part) => parts.set(person, [...(parts.get(person) ?? []), part]);
  for (const { dateLabel, sessions } of programme) {
    for (const { id, people: named, start, title } of sessions) {
      for (const { detail, id: person, role } of named) add(person, { id, href: `#session-${id}`, role: detail ? `${role}, ${detail}` : role, title, when: [dateLabel, start].filter(Boolean).join(", ") || undefined });
    }
  }
  for (const { id, judges, title } of competitions) for (const { id: person, role } of judges) add(person, { id, href: `#competition-${id}`, role, title, competition: true });
  return people.map((person) => {
    const own = parts.get(person.id) ?? [];
    return { ...person, parts: own, roles: [person.part, ...own.map(({ role }) => role)].filter((role, i, all): role is string => Boolean(role) && all.findIndex((other) => other?.toLowerCase() === role?.toLowerCase()) === i) };
  });
}

/** Whether there is more to say than what the list shows. */
const hasProfile = ({ biography, parts, profile }: Known) => Boolean(biography || parts.length || profile);

function Name({ person }: { person: Known }) {
  const name = <Words text={person.name} />;
  return hasProfile(person) ? (
    <a href={personAddress(person.id)} aria-haspopup="dialog" className="after:absolute after:inset-0">
      <span className="summit-underline">{name}</span>
    </a>
  ) : (
    name
  );
}

function Lines({ person: { designation, institution, roles } }: { person: Known }) {
  return (
    <>
      {roles.length > 0 && <Words as="p" text={roles.length > 2 ? `${roles.slice(0, 2).join(", ")} and more` : roles.join(", ")} className="mt-1 text-sm break-words text-forest" />}
      {(designation || institution) && <Words as="p" text={[designation, institution].filter(Boolean).join(", ")} className="mt-1 text-sm leading-snug break-words text-charcoal/75" />}
    </>
  );
}

function Portraits({ people }: { people: Known[] }) {
  return (
    <ol className="summit-portraits">
      {people.map((person) => (
        <li key={person.id} className="group/card relative min-w-0">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg">
            <div className="absolute inset-0 transition-transform duration-[1.2s] ease-editorial motion-safe:group-focus-within/card:scale-[1.04] motion-safe:group-hover/card:scale-[1.04]">
              <Portrait image={person.image && { ...person.image, alt: "" }} sizes={(k) => `(min-width: 1280px) ${Math.ceil(13 * k)}rem, (min-width: 1024px) ${Math.ceil(23 * k)}vw, (min-width: 640px) ${Math.ceil(30 * k)}vw, ${Math.ceil(45 * k)}vw`} />
            </div>
          </div>
          <h3 className="mt-3.5 font-serif text-lg leading-snug tracking-tight break-words">
            <Name person={person} />
          </h3>
          <Lines person={person} />
        </li>
      ))}
    </ol>
  );
}

/** For an edition of which few portraits exist. A page of empty frames would only show what is missing. */
function Register({ people }: { people: Known[] }) {
  return (
    <ol className="summit-register">
      {people.map((person) => (
        <li key={person.id} className="group/card relative flex gap-4 border-t border-charcoal/20 py-5">
          {person.image && <Face image={person.image} size={64} />}
          <div className="min-w-0">
            <h3 className="font-serif text-xl leading-snug tracking-tight break-words">
              <Name person={person} />
            </h3>
            <Lines person={person} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function People({ people }: { people: Known[] }) {
  const portraits = people.filter(({ image }) => image).length * 3 >= people.length * 2;
  const List = portraits ? Portraits : Register;
  const first = portraits ? 12 : 24;
  if (people.length <= first + 6) return <List people={people} />;
  return (
    <>
      <List people={people.slice(0, first)} />
      <Rest label={`Show all ${plural(people.length, "person", "people")}`}>
        <div className={portraits ? "mt-10 sm:mt-14" : ""}>
          <List people={people.slice(first)} />
        </div>
      </Rest>
    </>
  );
}

/** The profiles, each a dialog of the browser. They open from every place that names the person. */
export function Profiles({ people }: { people: Known[] }) {
  return people.filter(hasProfile).map(({ biography, designation, id, image, institution, name, part, parts, profile }) => (
    <dialog key={id} id={`person-${id}`} data-profile data-lenis-prevent aria-labelledby={`name-${id}`} className="summit-profile">
      <div className="flex items-start justify-between gap-6">
        {image ? <Face image={image} size={176} /> : <span />}
        <button type="button" data-close aria-label="Close" className="summit-close">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <h2 id={`name-${id}`} lang={textLanguage(name)} className="mt-6 font-serif text-3xl leading-tight tracking-tight break-words sm:text-4xl">
        {name}
      </h2>
      {(designation || institution) && <Words as="p" text={[designation, institution].filter(Boolean).join(", ")} className="mt-2.5 leading-snug break-words text-charcoal/80" />}
      {part && <Words as="p" text={part} className="mt-1.5 text-sm text-forest" />}
      {biography && <Prose text={biography} className="mt-7 leading-relaxed text-charcoal/85" />}
      {profile && (
        <p className="mt-6">
          <a href={profile} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-charcoal/45 px-5 py-2.5 text-sm font-medium transition-colors duration-300 hover:border-forest hover:bg-forest hover:text-ivory">
            Professional profile
            <span className="sr-only"> of {name} (opens in a new tab)</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </p>
      )}
      {parts.length > 0 && (
        <>
          <h3 className="mt-9 font-serif text-xl tracking-tight">At this Summit</h3>
          <ul className="summit-parts">
            {parts.map(({ competition, href, id: at, role, title, when }, i) => (
              <li key={i}>
                {competition ? (
                  <a href={href} className="summit-took-part">
                    <Words text={title} className="summit-link" />
                    <span className="summit-post">{role}</span>
                  </a>
                ) : (
                  <SessionLink id={at} title={title} when={[role, when].filter(Boolean).join(" · ")} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </dialog>
  ));
}
