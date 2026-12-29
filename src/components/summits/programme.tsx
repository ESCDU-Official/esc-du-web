import { Fragment } from "react";
import { Mixed, Prose, textLanguage } from "@/components/about/prose";
import { VideoPlayer } from "@/components/media/video-player";
import { dateParts, dayLabel } from "@/lib/event-times";
import type { NamedPerson, SummitPage, SummitPerson, SummitSession } from "@/lib/cms/queries";
import { JoinOnline } from "./live";
import { Face, Files, OtherSite, plural, Sign, Words } from "./parts";
import { ProgrammeDays, type ProgrammeDay } from "./programme-days";

/** From this many sessions on, one day is shown at a time. */
const LONG = 10;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekdayOf = (date: string) => WEEKDAYS[new Date(date).getUTCDay()];

export const personAddress = (id: string) => `#person-${id}`;
export const sessionAddress = (id: string) => `#session-${id}`;

type People = Map<string, SummitPerson>;
type Clock = Pick<SummitPage, "builtAt" | "dates">;

/** Whether the people fit beside the text without reaching far below it: a line of text holds about 80 letters, a person three lines. */
const fitsBeside = ({ description = "", people, video }: SummitSession) =>
  Boolean(video) || description.split(/\n+/).reduce((lines, text) => lines + Math.ceil(text.length / 80) + 0.8, 0) + 3 >= people.length * 3;

/** Somebody in a session or on a jury. The name opens the profile, so nothing about the person is repeated here. */
export function Named({ people, person: { designation, detail, id, institution, name, role } }: { people: People; person: NamedPerson }) {
  const image = people.get(id)?.image;
  return (
    <li className="summit-named">
      {image && <Face image={image} size={48} />}
      <span className="min-w-0">
        <a href={personAddress(id)} aria-haspopup="dialog" lang={textLanguage(name)} className="summit-link">
          <Mixed text={name} />
        </a>
        <span className="summit-role">
          {role}
          {detail && (
            <>
              {", "}
              <Words text={detail} />
            </>
          )}
        </span>
        {(designation || institution) && <Words text={[designation, institution].filter(Boolean).join(", ")} className="summit-post" />}
      </span>
    </li>
  );
}

/** "Dr A, Dr B, Dr C and 4 more", for a session that is closed. */
function Names({ people }: { people: NamedPerson[] }) {
  const names = [...new Map(people.map(({ id, name }) => [id, name])).values()];
  const shown = names.length > 4 ? names.slice(0, 3) : names;
  return (
    <span className="summit-names">
      {shown.map((name, i) => (
        <Fragment key={i}>
          {i > 0 && ", "}
          <Words text={name} />
        </Fragment>
      ))}
      {names.length > shown.length && ` and ${names.length - shown.length} more`}
    </span>
  );
}

function Session({ clock, people, session: s, until }: { clock: Clock; people: People; session: SummitSession; until?: string }) {
  const more = s.description || s.people.length || s.video || s.documents.length || s.links.length || s.onlineLink;
  const where = [until && `until ${until}`, s.place, s.format].filter((x): x is string => Boolean(x));
  const head = (
    <span className="summit-session">
      <span className="block min-w-0">
        {(s.kind || where.length > 0) && (
          <span className="flex flex-wrap gap-x-3 text-sm text-charcoal/75">
            {s.kind && <span className="font-medium text-forest">{s.kind}</span>}
            {where.map((text) => (
              <Words key={text} text={text} className="break-words" />
            ))}
          </span>
        )}
        <Words as="h4" serif text={s.title} className="mt-1 font-serif text-[1.375rem] leading-snug tracking-tight break-words sm:text-2xl" />
      </span>
      {s.people.length > 0 && <Names people={s.people} />}
    </span>
  );
  return (
    <article id={`session-${s.id}`} className="summit-target">
      {!more ? (
        <div className="py-5">{head}</div>
      ) : (
        <details data-opens className="summit-details group/open">
          <summary className="group/line grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-6 py-5">
            {head}
            <Sign />
          </summary>
          <div className="@container pb-9">
            <div className="summit-inside" data-beside={(s.people.length > 0 && fitsBeside(s)) || undefined}>
              {s.description && <Prose text={s.description} className="max-w-3xl leading-relaxed text-charcoal/85" />}
              {s.people.length > 0 && (
                <ul aria-label="People in this session" className="summit-cast">
                  {s.people.map((person, i) => (
                    <Named key={i} people={people} person={person} />
                  ))}
                </ul>
              )}
              <div className="min-w-0 space-y-5">
                {s.video && (
                  <div className="max-w-2xl">
                    <VideoPlayer id={s.video} title={s.title} />
                  </div>
                )}
                {s.onlineLink && <JoinOnline {...clock} href={s.onlineLink} label="Join this session online" on="light" />}
                <Files documents={s.documents} />
                {s.links.length > 0 && (
                  <ul className="space-y-1">
                    {s.links.map(({ title, url }) => (
                      <li key={url + title}>
                        <OtherSite href={url}>
                          <Words text={title} />
                        </OtherSite>
                      </li>
                    ))}
                  </ul>
                )}
                <p>
                  <a href={sessionAddress(s.id)} className="py-1 text-sm text-charcoal/75 underline decoration-charcoal/35 underline-offset-4 hover:text-forest">
                    Link to this session
                  </a>
                </p>
              </div>
            </div>
          </div>
        </details>
      )}
    </article>
  );
}

/** Sessions that begin together stand side by side. */
function toSlots(sessions: SummitSession[]) {
  const slots: SummitSession[][] = [];
  for (const session of sessions) {
    const last = slots.at(-1);
    if (session.start && last?.[0].start === session.start) last.push(session);
    else slots.push([session]);
  }
  return slots;
}

function Day({ clock, people, sessions }: { clock: Clock; people: People; sessions: SummitSession[] }) {
  const timed = sessions.some(({ start }) => start);
  return (
    <ol className="summit-timeline" data-timed={timed || undefined}>
      {toSlots(sessions).map((slot) => {
        const { end, id, parallel, start } = slot[0];
        const together = slot.length > 1;
        const sameEnd = slot.every((session) => session.end === end);
        return (
          <li key={id} className="summit-slot">
            {timed && (
              <p className="summit-time">
                {start ? (
                  <>
                    <span className="font-serif text-xl tracking-tight text-charcoal tabular-nums">{start}</span>
                    {end && sameEnd && <span className="tabular-nums"> to {end}</span>}
                    {(together || parallel) && <span className="summit-together">{together ? `${slot.length} at the same time` : "Overlaps with another session"}</span>}
                  </>
                ) : (
                  <span>Time not given</span>
                )}
              </p>
            )}
            <div className={together ? "summit-parallel" : "min-w-0"}>
              {slot.map((session, i) => (
                <div key={session.id} className="min-w-0" style={together ? ({ "--i": i } as React.CSSProperties) : undefined}>
                  <Session clock={clock} people={people} session={session} until={together && !sameEnd ? session.end : undefined} />
                </div>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Programme({ people, summit: { builtAt, dates, programme } }: { people: People; summit: SummitPage }) {
  const clock = { builtAt, dates };
  const count = programme.reduce((sum, { sessions }) => sum + sessions.length, 0);
  const label = (date?: string) => (date ? `${weekdayOf(date)}, ${dayLabel(date)}` : "Date not given");

  if (programme.length > 1 && count > LONG) {
    const days = programme.map(({ date, sessions }): ProgrammeDay => {
      const parts = date ? dateParts(date) : undefined;
      return { key: date ?? "undated", label: label(date), day: parts?.day.replace(/^0/, ""), month: parts && `${parts.month} ${parts.year}`, weekday: date && weekdayOf(date), count: plural(sessions.length, "session") };
    });
    return (
      <>
        <ProgrammeDays
          days={days}
          panels={programme.map(({ date, sessions }) => (
            <div key={date ?? ""}>
              <h3 className="sr-only">{label(date)}</h3>
              <Day clock={clock} people={people} sessions={sessions} />
            </div>
          ))}
        />
        <noscript>
          <style>{"[data-day][hidden]{display:block!important}.summit-days{display:none}"}</style>
        </noscript>
      </>
    );
  }
  return (
    <div className="space-y-16">
      {programme.map(({ date, sessions }) => (
        <div key={date ?? ""}>
          {(date || programme.length > 1) && <h3 className="mb-2 font-serif text-3xl tracking-tight">{label(date)}</h3>}
          <Day clock={clock} people={people} sessions={sessions} />
        </div>
      ))}
    </div>
  );
}

/** Also for the profiles. */
export function SessionLink({ id, when, title }: { id: string; title: string; when?: string }) {
  return (
    <a href={sessionAddress(id)} className="summit-took-part">
      <Words text={title} className="summit-link" />
      {when && <span className="summit-post">{when}</span>}
    </a>
  );
}
