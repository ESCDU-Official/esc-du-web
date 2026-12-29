import Image from "next/image";
import Link from "next/link";
import { Prose } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { ArticleBody, ImageCaption } from "@/components/announcements/article-body";
import { banglaFonts } from "@/lib/bangla-fonts";
import { getSummitNeighbours, type SummitPage } from "@/lib/cms/queries";
import { Competitions, isDescribed, Results } from "./competitions";
import { DeepLinks } from "./deep-links";
import { Opening } from "./opening";
import { OtherSite, Part, plural, Words } from "./parts";
import { People, peopleOf, Profiles } from "./people";
import { SummitPhotographs } from "./photographs";
import { Programme } from "./programme";
import { Albums, Library, Neighbours, Partners, Press } from "./record";
import { RecordingPlayer, type Recording } from "./recordings";
import { SectionNav } from "./section-nav";
import "./summit.css";

/** A page with fewer things than this is read by scrolling. */
const LONG = 16;

/*
 * One edition of the Bangladesh Economics Summit, for visitors and for the
 * preview of a draft. A part is only there when it has something to show, and
 * nothing says that something is missing: of an old edition, much is not known.
 *
 * What is read on the server stays there. Only what opens, plays or follows
 * the clock is sent to the browser as a component.
 */
export async function SummitEdition({ summit }: { summit: SummitPage }) {
  const { albums, body, builtAt, competitions, cover, dates, documents, event, language, partners, photographs, poster, press, programme, publications, recordings, summary, venues, year } = summit;
  const neighbours = await getSummitNeighbours(year);
  const clock = { builtAt, dates };
  const people = peopleOf(summit);
  const byId = new Map(people.map((person) => [person.id, person]));

  const sessions = programme.reduce((sum, day) => sum + day.sessions.length, 0);
  const days = programme.filter(({ date }) => date).length;
  const described = competitions.filter(isDescribed);
  const won = competitions.filter(({ results }) => results.length);
  const partnerCount = partners.reduce((sum, group) => sum + group.partners.length, 0);
  // Each video once: a session keeps its own, and this is the way to all of them.
  const videos: Recording[] = [
    ...recordings,
    ...programme.flatMap(({ dateLabel, sessions: list }) => list.flatMap(({ kind, title, video }) => (video ? [{ title, video, note: [kind, dateLabel].filter(Boolean).join(", ") || undefined }] : []))),
  ];
  const places = venues.length > 2 || venues.some(({ address, mapUrl }) => address || mapUrl);
  const besides = poster && cover;
  const overview = Boolean(summary || body || places || event || besides);

  const parts = [
    overview && { id: "overview", label: "Overview" },
    sessions && { id: "programme", label: "Programme" },
    people.length && { id: "people", label: "People" },
    described.length && { id: "competitions", label: "Competitions" },
    won.length && { id: "results", label: "Results" },
    videos.length && { id: "recordings", label: "Recordings" },
    (albums.length || photographs.length) && { id: "photographs", label: "Photographs" },
    (documents.length || publications.length) && { id: "documents", label: publications.length ? (documents.length ? "Documents" : "Publications") : "Documents" },
    press.length && { id: "press", label: "Press" },
    partnerCount && { id: "partners", label: "Partners" },
  ].filter((part) => typeof part === "object");
  const amount = sessions + people.length + competitions.length + partnerCount + press.length + photographs.length;

  return (
    <article data-summit aria-labelledby="page-title" className={`summit ${banglaFonts}`}>
      <Opening summit={summit} />
      {parts.length > 3 && amount > LONG && <SectionNav sections={parts} title={[summit.title.split(" ")[0], "Summit", year].filter(Boolean).join(" ")} />}

      {overview && (
        <section id="overview" data-ground="ivory" aria-label="Overview" className="summit-part py-20 sm:py-28">
          <div className={`container-x grid items-start gap-x-16 gap-y-14 ${besides || places || event ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:gap-x-28" : ""}`}>
            <div className="min-w-0">
              {summary && <Prose serif text={summary} className="max-w-4xl font-serif text-[clamp(1.6rem,3vw,2.5rem)] leading-[1.3] font-light tracking-[-0.01em]" />}
              {body && (
                <div lang={language} className={`max-w-[44rem] ${summary ? "mt-12" : ""}`}>
                  <ArticleBody body={body} preview={summit.preview} />
                </div>
              )}
            </div>
            {(besides || places || event) && (
              <aside aria-label="About this edition" className="min-w-0 space-y-10">
                {besides && (
                  <figure>
                    <Image src={poster.src} alt={poster.alt} width={poster.width} height={poster.height} unoptimized={poster.unoptimized} sizes="(min-width: 1024px) 22rem, 92vw" style={{ width: widthWithin(poster, "36rem") }} className="h-auto bg-sage shadow-[0_30px_50px_-30px_rgb(10_31_21/0.6)]" />
                    <ImageCaption credit={poster.credit} className="text-charcoal/75" />
                  </figure>
                )}
                {places && (
                  <div id="venues" className="summit-target border-t border-charcoal/25 pt-4">
                    <h2 className="text-sm text-charcoal/75">{venues.length > 1 ? "Venues" : "Venue"}</h2>
                    <ul className="mt-3 space-y-4">
                      {venues.map(({ address, mapUrl, name }, i) => (
                        <li key={i}>
                          <Words as="p" text={name} className="font-medium break-words" />
                          {address && <Words as="p" text={address} className="mt-0.5 text-sm break-words text-charcoal/75" />}
                          {mapUrl && (
                            <OtherSite href={mapUrl}>
                              Open the map<span className="sr-only"> for {name}</span>
                            </OtherSite>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {event && (
                  <div className="border-t border-charcoal/25 pt-4">
                    <h2 className="text-sm text-charcoal/75">Related event</h2>
                    <p className="mt-3">
                      <Link href={event.href} lang={event.language} className="font-medium break-words text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest">
                        {event.title}
                      </Link>
                    </p>
                  </div>
                )}
              </aside>
            )}
          </div>
        </section>
      )}

      {sessions > 0 && (
        <Part id="programme" ground="paper" title="Programme" note={[plural(sessions, "session"), days > 1 && plural(days, "day"), programme.some((day) => day.sessions.some(({ start }) => start)) && "Dhaka time"].filter(Boolean).join(" · ")}>
          <Programme people={byId} summit={summit} />
        </Part>
      )}
      {people.length > 0 && (
        <Part id="people" ground="sage" title="People" note={people.length > 1 ? `${people.length} speakers, guests and other participants` : undefined}>
          <People people={people} />
        </Part>
      )}
      {described.length > 0 && (
        <Part id="competitions" title="Competitions" note={described.length > 1 ? `${described.length} competitions` : undefined}>
          <Competitions announced={summit.phase === "upcoming" || summit.phase === "ongoing"} clock={clock} competitions={described} people={byId} />
        </Part>
      )}
      {won.length > 0 && (
        <Part id="results" ground="dark" title="Results" note={plural(won.reduce((sum, { results }) => sum + results.length, 0), "award")}>
          <Results competitions={won} />
        </Part>
      )}
      {videos.length > 0 && (
        <Part id="recordings" ground="paper" title="Recordings" note={plural(videos.length, "video")}>
          <RecordingPlayer recordings={videos} />
        </Part>
      )}
      {(albums.length > 0 || photographs.length > 0) && (
        <Part id="photographs" title="Photographs">
          {albums.length > 0 && <Albums albums={albums} />}
          {photographs.length > 0 && (
            <div className={albums.length ? "mt-16" : ""}>
              <SummitPhotographs photos={photographs} title={[summit.title, year].filter(Boolean).join(", ")} />
            </div>
          )}
        </Part>
      )}
      {(documents.length > 0 || publications.length > 0) && (
        <Part id="documents" ground="paper" title={publications.length ? (documents.length ? "Documents and publications" : "Publications") : "Documents"}>
          <Library documents={documents} publications={publications} />
        </Part>
      )}
      {press.length > 0 && (
        <Part id="press" title="In the press">
          <Press press={press} />
        </Part>
      )}
      {partnerCount > 0 && (
        <Part id="partners" ground="sage" title={year ? `Partners of the ${year} Summit` : "Partners"}>
          <Partners partners={partners} />
        </Part>
      )}
      <Neighbours {...neighbours} />
      <Profiles people={people} />
      <DeepLinks />
    </article>
  );
}
