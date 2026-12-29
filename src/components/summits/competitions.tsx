import { Prose } from "@/components/about/prose";
import type { SummitCompetition, SummitPage, SummitPerson } from "@/lib/cms/queries";
import { LiveRegistration } from "./live";
import { Files, plural, Sign, Words } from "./parts";
import { Named } from "./programme";
import { Rest } from "./rest";

type Clock = Pick<SummitPage, "builtAt" | "dates">;

/** Whether there is anything to read about it, besides who won. */
export const isDescribed = (c: SummitCompetition) =>
  Boolean(c.topic || c.description || c.eligibility || c.teamSize || c.rules || c.prizes || c.dates.length || c.judges.length || c.documents.length || c.registration.state !== "none" || !c.results.length);

function Detail({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="min-w-0 border-t border-charcoal/20 pt-4">
      <h4 className="text-sm text-charcoal/75">{label}</h4>
      <div className="mt-2 leading-relaxed break-words">{children}</div>
    </div>
  );
}

function Competition({ announced, clock, competition: c, open, people }: { announced: boolean; clock: Clock; competition: SummitCompetition; open: boolean; people: Map<string, SummitPerson> }) {
  const more = c.description || c.eligibility || c.teamSize || c.rules || c.prizes || c.dates.length || c.judges.length || c.documents.length;
  const head = (
    <span className="block min-w-0">
      {c.kind && <span className="block text-sm font-medium text-forest">{c.kind}</span>}
      <Words as="h3" serif text={c.title} className="mt-1 font-serif text-[1.75rem] leading-tight tracking-tight break-words sm:text-4xl" />
      {c.topic && <Words text={c.topic} className="mt-3 block max-w-3xl font-serif text-lg leading-snug break-words text-charcoal/80 italic [&:lang(bn)]:not-italic sm:text-xl" />}
    </span>
  );
  return (
    <article id={`competition-${c.id}`} className="summit-target border-t border-charcoal/25">
      {more ? (
        <details data-opens open={open} className="summit-details group/open">
          <summary className="group/line grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-6 py-7">
            {head}
            <Sign />
          </summary>
          <div className="pb-10">
            {c.description && <Prose text={c.description} className="max-w-3xl text-lg leading-relaxed text-charcoal/85" />}
            <div className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
              {c.dates.length > 0 && (
                <Detail label="Dates">
                  <dl className="space-y-2">
                    {c.dates.map(({ label, title }, i) => (
                      <div key={i} className="flex flex-wrap justify-between gap-x-6">
                        <dt>
                          <Words text={title} />
                        </dt>
                        {(label || announced) && <dd className="font-medium">{label ?? "To be announced"}</dd>}
                      </div>
                    ))}
                  </dl>
                </Detail>
              )}
              {c.eligibility && (
                <Detail label="Who can take part">
                  <Prose text={c.eligibility} />
                </Detail>
              )}
              {c.teamSize && (
                <Detail label="Team size">
                  <Words text={c.teamSize} />
                </Detail>
              )}
              {c.prizes && (
                <Detail label="Prizes">
                  <Prose text={c.prizes} />
                </Detail>
              )}
              {c.judges.length > 0 && (
                <Detail label={c.judges.length === 1 ? "Judge" : "Judges"}>
                  <ul className="space-y-4">
                    {c.judges.map((judge, i) => (
                      <Named key={i} people={people} person={judge} />
                    ))}
                  </ul>
                </Detail>
              )}
              {c.documents.length > 0 && (
                <Detail label="Documents">
                  <Files documents={c.documents} />
                </Detail>
              )}
            </div>
            {c.rules && (
              <div className="mt-10 max-w-3xl border-t border-charcoal/20 pt-4">
                <h4 className="text-sm text-charcoal/75">Rules</h4>
                <Prose text={c.rules} className="mt-3 space-y-2! leading-relaxed text-charcoal/85" />
              </div>
            )}
          </div>
        </details>
      ) : (
        <div className="py-7">{head}</div>
      )}
      <div className="pb-8 empty:hidden">
        <LiveRegistration {...clock} label="Take part" on="light" registration={c.registration} />
      </div>
      {c.results.length > 0 && (
        <p className="pb-7">
          <a href={`#results-${c.id}`} className="py-1 text-sm font-medium text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest">
            {plural(c.results.length, "result")}
          </a>
        </p>
      )}
    </article>
  );
}

const FIRST = 8;

/** `announced`: a date that is missing is still to come. Of a past edition it is only not known. */
export function Competitions({ announced, clock, competitions, people }: { announced: boolean; clock: Clock; competitions: SummitCompetition[]; people: Map<string, SummitPerson> }) {
  const list = (some: SummitCompetition[]) => some.map((competition) => <Competition key={competition.id} announced={announced} clock={clock} competition={competition} people={people} open={competitions.length <= 2} />);
  if (competitions.length <= FIRST + 2) return <div className="border-b border-charcoal/25">{list(competitions)}</div>;
  return (
    <>
      <div className="border-b border-charcoal/25">{list(competitions.slice(0, FIRST))}</div>
      <Rest label={`Show all ${competitions.length} competitions`}>
        <div className="border-b border-charcoal/25">{list(competitions.slice(FIRST))}</div>
      </Rest>
    </>
  );
}

/** Who won, exactly as it was announced: every award in its own words, in the order of the editor, and none made to look higher than another. */
function Honours({ competition: { id, results, title } }: { competition: SummitCompetition }) {
  return (
    <article id={`results-${id}`} className="min-w-0 summit-target break-inside-avoid border-t border-ivory/35 pt-6">
      <Words as="h3" serif text={title} className="font-serif text-2xl leading-snug tracking-tight break-words text-mint" />
      <ol className="mt-4">
        {results.map(({ award, entry, institution, names, note, team }, i) => (
          <li key={i} className="grid gap-x-8 gap-y-1.5 border-b border-ivory/20 py-5 last:border-b-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
            <Words as="p" text={award} className="pt-1 text-sm break-words text-ivory/85" />
            <div className="min-w-0">
              {(team || names) && <Words as="p" serif text={(team || names)!} className="font-serif text-xl leading-snug break-words sm:text-2xl" />}
              {team && names && <Words as="p" text={names} className="mt-1.5 leading-relaxed break-words text-ivory/90" />}
              {institution && <Words as="p" text={institution} className="mt-1 text-sm break-words text-ivory/80" />}
              {entry && <Words as="p" text={entry} className="mt-2 font-serif break-words text-ivory/90 italic [&:lang(bn)]:not-italic" />}
              {note && <Words as="p" text={note} className="mt-1.5 text-sm break-words text-ivory/80" />}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function Results({ competitions }: { competitions: SummitCompetition[] }) {
  const columns = competitions.length > 1 ? "grid items-start gap-x-16 gap-y-14 lg:grid-cols-2" : "max-w-4xl";
  const list = (some: SummitCompetition[]) => some.map((competition) => <Honours key={competition.id} competition={competition} />);
  if (competitions.length <= FIRST) return <div className={columns}>{list(competitions)}</div>;
  return (
    <>
      <div className={columns}>{list(competitions.slice(0, FIRST - 2))}</div>
      <Rest on="dark" label={`Show the results of all ${competitions.length} competitions`}>
        <div className={`mt-14 ${columns}`}>{list(competitions.slice(FIRST - 2))}</div>
      </Rest>
    </>
  );
}
