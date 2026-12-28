import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArticleBody } from "@/components/announcements/article-body";
import type { Registration } from "@/content/summits";
import { getSummitOverview, getSummitPreview, isPreview, type NamedPerson, type SummitPage } from "@/lib/cms/queries";

export const metadata: Metadata = { title: "Summit preview", robots: { index: false } };

// Only for the signed-in Super Admin, so it is never stored.
export const dynamic = "force-dynamic";

/*
 * What the editor's Preview button opens: the content of the latest draft, in
 * the order of the website, to check it before publishing. It is plain on
 * purpose. The public pages of the Summits get a design of their own, and
 * read the same data.
 */
export default async function SummitPreview({ params }: PageProps<"/summits/preview/[id]">) {
  if (!(await isPreview())) notFound();
  const { id } = await params;
  if (id === "overview") return <Overview />;
  const summit = await getSummitPreview(id);
  if (!summit) notFound();
  return <Contents summit={summit} />;
}

const list = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" · ");
const people = (named: NamedPerson[]) => named.map(({ detail, name, role }) => `${name} (${[role, detail].filter(Boolean).join(", ")})`).join("; ");

function registrationText(registration: Registration) {
  const { state } = registration;
  if (state === "none") return "No registration";
  if (state === "stopped") return "Closed, because the Summit is postponed or cancelled";
  if (state === "unavailable") return "Not possible, because the related event is not published or has no registration link";
  if (state === "closed") return `Closed${registration.deadlineLabel ? `. The deadline was ${registration.deadlineLabel}` : ""}`;
  return `Open${registration.deadlineLabel ? ` until ${registration.deadlineLabel}` : ""}, at ${registration.link}`;
}

function Frame({ children, note, title }: { children: ReactNode; note: string; title: string }) {
  return (
    <article aria-labelledby="page-title" className="border-b border-charcoal/10 pt-40 pb-24 sm:pt-48">
      <div className="container-x max-w-4xl">
        <p className="text-sm text-charcoal/70">{note}</p>
        <h1 id="page-title" className="mt-4 font-serif text-4xl break-words sm:text-5xl">
          {title}
        </h1>
        {children}
      </div>
    </article>
  );
}

function Part({ children, count, title }: { children: ReactNode; count?: number; title: string }) {
  if (count === 0) return null;
  return (
    <section className="mt-12 border-t border-charcoal/15 pt-8">
      <h2 className="font-serif text-2xl">
        {title}
        {count !== undefined && <span className="text-charcoal/70"> ({count})</span>}
      </h2>
      <div className="mt-5 space-y-5 break-words">{children}</div>
    </section>
  );
}

/** A label and its text. Nothing without a text. */
const Fact = ({ label, value }: { label: string; value?: string }) =>
  value ? (
    <p className="whitespace-pre-line">
      <strong className="font-medium">{label}:</strong> {value}
    </p>
  ) : null;

const Files = ({ documents }: { documents: SummitPage["documents"] }) =>
  documents.length > 0 && (
    <ul>
      {documents.map(({ href, size, title }) => (
        <li key={href}>
          <a href={href} className="underline underline-offset-4">
            {title}
          </a>{" "}
          <span className="text-charcoal/70">{size}</span>
        </li>
      ))}
    </ul>
  );

const Picture = ({ alt, className = "h-40", src }: { alt: string; className?: string; src: string }) => (
  // Drafts are only sent to somebody who is signed in, which the image optimizer is not.
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} loading="lazy" className={`${className} w-auto max-w-full rounded-lg object-contain`} />
);

function Contents({ summit }: { summit: SummitPage }) {
  const { albums, competitions, documents, partners, photographs, press, programme, publications, recordings } = summit;
  return (
    <Frame title={summit.title} note={`Preview of the contents, for checking. ${summit.draft ? "This is the last saved draft." : "This is what is published."} The page for visitors looks different.`}>
      {summit.notice && <p className="mt-6 border-l-2 border-crimson pl-5 whitespace-pre-line">{summit.notice}</p>}
      <div className="mt-6 space-y-2">
        <Fact label="Address" value={summit.href ?? "None until the year is entered"} />
        <Fact label="Theme" value={summit.theme} />
        <Fact label="Status" value={summit.phase} />
        <Fact label="Dates" value={summit.dateLabel} />
        <Fact label="Format" value={summit.format} />
        <Fact label="Venues" value={summit.venues.map(({ address, name }) => [name, address].filter(Boolean).join(", ")).join("; ")} />
        <Fact label="Online" value={summit.onlineLink} />
        <Fact label="Registration" value={registrationText(summit.registration)} />
        <Fact label="Related event" value={summit.event?.title} />
      </div>
      {summit.summary && <p className="mt-8 text-xl leading-relaxed">{summit.summary}</p>}
      <div className="mt-8 flex flex-wrap gap-4">
        {summit.cover && <Picture {...summit.cover} />}
        {summit.poster && <Picture {...summit.poster} />}
      </div>
      {summit.body && (
        <div className="mt-8" lang={summit.language}>
          <ArticleBody body={summit.body} preview={summit.preview} />
        </div>
      )}

      <Part title="Programme" count={programme.reduce((sum, day) => sum + day.sessions.length, 0)}>
        {programme.map(({ date, dateLabel, sessions }) => (
          <div key={date ?? "none"}>
            <h3 className="font-serif text-xl">{dateLabel ?? "Day not given"}</h3>
            <ul className="mt-3 space-y-5">
              {sessions.map((session) => (
                <li key={session.id} className="space-y-1">
                  <p className="font-medium">{session.title}</p>
                  <p className="text-charcoal/70">{list(session.timeLabel, session.parallel && "at the same time as another", session.kind, session.place, session.format)}</p>
                  {session.people.length > 0 && <p>{people(session.people)}</p>}
                  {session.description && <p className="whitespace-pre-line">{session.description}</p>}
                  <Fact label="Join" value={session.onlineLink} />
                  <Fact label="Recording" value={session.video && `youtube.com/watch?v=${session.video}`} />
                  <Files documents={session.documents} />
                  {session.links.map(({ title, url }) => (
                    <Fact key={url} label={title} value={url} />
                  ))}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Part>

      <Part title="People" count={summit.people.length}>
        <ul className="space-y-6">
          {summit.people.map((person) => (
            <li key={person.id} className="flex gap-5">
              {person.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={person.image.src} alt="" loading="lazy" className="h-25 w-20 shrink-0 rounded-lg object-cover" style={{ objectPosition: person.image.position }} />
              )}
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{person.name}</p>
                <p className="text-charcoal/70">{list(person.part, person.designation, person.institution)}</p>
                {person.biography && <p className="whitespace-pre-line">{person.biography}</p>}
                <Fact label="Profile" value={person.profile} />
              </div>
            </li>
          ))}
        </ul>
      </Part>

      <Part title="Competitions" count={competitions.length}>
        {competitions.map((competition) => (
          <div key={competition.id} className="space-y-1">
            <h3 className="font-serif text-xl">{competition.title}</h3>
            <p className="text-charcoal/70">{list(competition.kind, competition.topic)}</p>
            {competition.description && <p className="whitespace-pre-line">{competition.description}</p>}
            <Fact label="Who can take part" value={competition.eligibility} />
            <Fact label="Team size" value={competition.teamSize} />
            <Fact label="Rules" value={competition.rules} />
            <Fact label="Prizes" value={competition.prizes} />
            {competition.registration.state !== "none" && <Fact label="Registration" value={registrationText(competition.registration)} />}
            {competition.dates.map(({ label, title }) => (
              <Fact key={title} label={title} value={label ?? "No date"} />
            ))}
            <Fact label="Judges" value={people(competition.judges)} />
            <Files documents={competition.documents} />
            {competition.results.length > 0 && (
              <ul className="list-disc pl-5">
                {competition.results.map((result, i) => (
                  <li key={i}>
                    <strong className="font-medium">{result.award}:</strong> {list(result.team, result.names, result.institution, result.entry, result.note)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </Part>

      <Part title="Partners" count={partners.reduce((sum, group) => sum + group.partners.length, 0)}>
        {partners.map(({ heading, partners: group }) => (
          <div key={heading ?? "none"}>
            {heading && <h3 className="font-medium">{heading}</h3>}
            <ul className="mt-2 flex flex-wrap items-center gap-6">
              {group.map(({ logo, name }, i) => (
                <li key={i}>
                  {logo && <Picture src={logo.src} alt="" className="h-14" />}
                  {name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Part>

      <Part title="Photographs and graphics" count={photographs.length}>
        <div className="flex flex-wrap gap-4">
          {photographs.map((photo) => (
            <Picture key={photo.src} {...photo} />
          ))}
        </div>
      </Part>
      <Part title="PDFs" count={documents.length}>
        <Files documents={documents} />
      </Part>
      <Part title="Recordings" count={recordings.length}>
        {recordings.map(({ title, video }) => (
          <Fact key={video} label={title} value={`youtube.com/watch?v=${video}`} />
        ))}
      </Part>
      <Part title="Press coverage" count={press.length}>
        {press.map(({ dateLabel, outlet, title, url }, i) => (
          <p key={i}>{list(title, outlet, dateLabel, url)}</p>
        ))}
      </Part>
      <Part title="Related content" count={albums.length + publications.length}>
        {[...albums, ...publications].map(({ href, title }) => (
          <Fact key={href} label={title} value={href} />
        ))}
      </Part>
    </Frame>
  );
}

async function Overview() {
  const overview = await getSummitOverview();
  if (!overview) notFound();
  return (
    <Frame title="Summit Overview" note="Preview of the contents, for checking. The page for visitors looks different.">
      <p className="mt-8 text-xl leading-relaxed">{overview.lead}</p>
      {overview.about && <p className="mt-6 whitespace-pre-line">{overview.about}</p>}
      {overview.photo && (
        <figure className="mt-8">
          <Picture {...overview.photo} className="h-64" />
          {overview.photoCaption && <figcaption className="mt-2 text-charcoal/70">{overview.photoCaption}</figcaption>}
        </figure>
      )}
      <Part title="Milestones" count={overview.milestones.length}>
        {overview.milestones.map(({ description, title, year }, i) => (
          <p key={i}>
            <strong className="font-medium">{list(year?.toString(), title)}</strong>
            {description && <span className="block">{description}</span>}
          </p>
        ))}
      </Part>
    </Frame>
  );
}
