/** Rules of the Bangladesh Economics Summit that the CMS, the website's server and the browser share. */
import {
  dayLabel,
  deadlineLabel,
  dhakaDay,
  parseTime,
  readDates,
  readDeadline,
  registrationCloses,
  statusAt,
  type EventDates,
  type EventStatus,
  type RegistrationDates,
} from "../lib/event-times";
import { articleText } from "./blog";
import { videoId } from "./video";

/** The most that one Summit can hold. All of it was tested; see the README of the testing workspace. */
export const SUMMIT_LIMITS = { files: 100, people: 120, sessions: 100, competitions: 20, partners: 40 } as const;

export const summitFormats = { "in-person": "In person", online: "Online", hybrid: "In person and online" } as const;

export const sessionKinds = {
  ceremony: "Ceremony",
  keynote: "Keynote",
  lecture: "Public lecture",
  panel: "Panel discussion",
  debate: "Policy debate",
  paper: "Paper presentation",
  workshop: "Workshop",
  competition: "Competition round",
  launch: "Launch",
  talk: "Talk or interview",
  break: "Break",
  other: "Other",
} as const;

/** What somebody does in one session. The same person can do something else in another. */
export const sessionRoles = {
  chair: "Session chair",
  moderator: "Moderator",
  keynote: "Keynote speaker",
  speaker: "Speaker",
  panelist: "Panelist",
  presenter: "Presenter",
  discussant: "Discussant",
  proposition: "For the motion",
  opposition: "Against the motion",
  judge: "Judge",
  quizmaster: "Quiz master",
  "chief-guest": "Chief guest",
  "special-guest": "Special guest",
  thanks: "Vote of thanks",
  host: "Host",
  other: "Other",
} as const;
export type SessionRole = keyof typeof sessionRoles;

export const competitionKinds = {
  essay: "Essay",
  paper: "Research paper",
  presentation: "Presentation",
  debate: "Debate",
  quiz: "Quiz",
  olympiad: "Olympiad",
  data: "Data visualisation",
  review: "Book review",
  other: "Other",
} as const;

/** Suggestions only. Every Summit has used its own words. */
export const awardSuggestions = ["Champion", "Runner-up", "Second runner-up", "Winner", "Honourable mention"];
export const partnerSuggestions = ["Organised with", "Sponsor", "Knowledge Partner", "Print Media Partner", "Media Partner", "Radio Partner", "Outreach Partner"];

type Text = string | null | undefined;
type List<T> = T[] | null | undefined;

export type Participant = { person?: Text; role?: Text; detail?: Text };
export type SessionTimes = { day?: Text; start?: Text; end?: Text };
type Session = SessionTimes & { title?: Text; participants?: List<Participant> };
type Competition = RegistrationDates & { title?: Text; topic?: Text; description?: Text; link?: Text; judges?: List<Participant>; results?: List<{ award?: Text; team?: Text; names?: Text }> };
type Person = { id?: Text; name?: Text; copiedFrom?: Text };

/** When a Summit is, and whether it goes ahead. */
export type SummitDates = {
  year?: number | null;
  startDate?: Text;
  endDate?: Text;
  datesToBeAnnounced?: boolean | null;
  dateNote?: Text;
  state?: Text;
};
export type SummitRecord = SummitDates & {
  number?: number | null;
  notice?: Text;
  summary?: Text;
  introduction?: unknown;
  registration?: (RegistrationDates & { source?: Text; link?: Text }) | null;
  people?: List<Person>;
  sessions?: List<Session>;
  competitions?: List<Competition>;
  partners?: List<unknown>;
  photographs?: List<unknown>;
  documents?: List<unknown>;
  recordings?: List<{ video?: Text }>;
};

// ——— Name and address ———

export const ordinal = (n: number) => {
  const last = n % 100 > 10 && n % 100 < 14 ? 0 : n % 10;
  return `${n}${["th", "st", "nd", "rd"][last] ?? "th"}`;
};
export const isSummitYear = (value: unknown) => Number.isInteger(value) && Number(value) >= 1973 && Number(value) <= 2100;
export const isSummitNumber = (value: unknown) => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 200;

/** "5th Bangladesh Economics Summit". */
export const summitTitle = ({ number }: { number?: unknown }) => (isSummitNumber(number) ? `${ordinal(Number(number))} Bangladesh Economics Summit` : undefined);
/** The last part of the address: /summits/2024. */
export const summitAddress = ({ year }: { year?: unknown }) => (isSummitYear(year) ? String(year) : undefined);

// ——— Dates and status ———

const DAY = 24 * 60 * 60 * 1000;
/** The first moment after a year in Dhaka. */
const endOfYear = (year: number) => Date.parse(`${year + 1}-01-01T00:00:00+06:00`);

/** The days that were entered, unless they are marked as still to be announced. */
export const datesOf = ({ datesToBeAnnounced, endDate, startDate }: SummitDates) => (datesToBeAnnounced ? undefined : readDates({ endDate, startDate }));

export type SummitPhase = EventStatus | "cancelled" | "postponed";
export const isStopped = (state: unknown): state is "cancelled" | "postponed" => state === "cancelled" || state === "postponed";

/**
 * Where a Summit stands. Without dates, one that is marked "to be announced" is
 * upcoming until its year is over. Every other one without dates is an older
 * Summit whose dates are not known.
 */
export function phaseOf(summit: SummitDates, now: number): SummitPhase {
  if (isStopped(summit.state)) return summit.state;
  const dates = datesOf(summit);
  if (dates) return statusAt(now, dates);
  if (!summit.year || now >= endOfYear(summit.year)) return "past";
  return summit.datesToBeAnnounced || now < endOfYear(summit.year - 1) ? "upcoming" : "past";
}

/** Every moment at which `phaseOf` can change, so that an open page can follow it by itself. */
export function momentsOf(summit: SummitDates): number[] {
  const dates = datesOf(summit);
  if (dates) return [dates.starts, dates.ends];
  return summit.year ? [endOfYear(summit.year - 1), endOfYear(summit.year)] : [];
}

// ——— Which editions lead the page about all of them ———

type Dated = { dates: SummitDates };
const untilYearEnds = ({ year }: SummitDates) => (year ? endOfYear(year) : 0);
/** A Summit without a day comes after those that have one in the same year. */
const beginsBy = (summit: SummitDates) => datesOf(summit)?.starts ?? untilYearEnds(summit);
const endsBy = (summit: SummitDates) => datesOf(summit)?.ends ?? untilYearEnds(summit);
/** How long visitors should still hear of one that was called off: a cancelled one until it would have ended, a postponed one until its year is over. */
const newsUntil = (summit: SummitDates) => (summit.state === "postponed" ? Math.max(endsBy(summit), untilYearEnds(summit)) : endsBy(summit));

/**
 * The editions that the page about the Summit begins with. `lead`: the one that
 * is happening, or else the next one. Only when there is neither, one that was
 * postponed or cancelled and that visitors may still wait for. `also`: the
 * others that are still to come. `latest`: the last one that took place.
 */
export function featuredOf<T extends Dated>(editions: T[], now: number): { also: T[]; latest?: T; lead?: T } {
  const phases = new Map(editions.map((edition) => [edition, phaseOf(edition.dates, now)]));
  const rank = (edition: T) => ["ongoing", "upcoming"].indexOf(phases.get(edition)!) >>> 0;
  const [lead, ...also] = editions
    .filter((edition) => phases.get(edition) !== "past" && (!isStopped(edition.dates.state) || now < newsUntil(edition.dates)))
    .sort((a, b) => rank(a) - rank(b) || beginsBy(a.dates) - beginsBy(b.dates));
  also.sort((a, b) => beginsBy(a.dates) - beginsBy(b.dates));
  const latest = editions.filter((edition) => phases.get(edition) === "past").reduce<T | undefined>((best, edition) => (best && endsBy(best.dates) >= endsBy(edition.dates) ? best : edition), undefined);
  return { also, latest, lead };
}

/** Every moment at which `featuredOf` can choose others. */
export const featuredMoments = (editions: Dated[]) =>
  [...new Set(editions.flatMap(({ dates }) => (isStopped(dates.state) ? [newsUntil(dates)] : momentsOf(dates))))].filter(Boolean).sort((a, b) => a - b);

/** Said to visitors. */
export const phaseLabels: Record<SummitPhase, string> = { upcoming: "Upcoming", ongoing: "Happening now", past: "Completed", postponed: "Postponed", cancelled: "Cancelled" };

/** "15–17 February 2024". Without a last day "From 7 April 2026", because nobody should have to guess it. */
export function summitDateLabel(summit: SummitDates, now: number) {
  const dates = datesOf(summit);
  if (summit.dateNote?.trim() && !summit.datesToBeAnnounced) return summit.dateNote.trim();
  if (dates) return summit.endDate ? dayLabel(dates.firstDay, dates.lastDay) : `From ${dayLabel(dates.firstDay)}`;
  return phaseOf(summit, now) === "upcoming" ? "Dates to be announced" : undefined;
}

// ——— Registration ———

export type Registration =
  | { state: "none" }
  /** The Summit is postponed or cancelled, which stops every way to register. */
  | { state: "stopped" }
  /** The linked event should say it, and cannot. Never replaced by a link that was entered here earlier. */
  | { state: "unavailable" }
  | { state: "closed"; deadlineLabel?: string }
  | { state: "open"; link: string; closes: number; deadlineLabel?: string };

/** What is needed of a linked event. Only a published one may be passed on. */
export type RegistrationEvent = EventDates & { registration?: (RegistrationDates & { link?: Text; type?: Text }) | null };

/** The latest moment at which anybody can register: when the Summit ends, or with its year while the dates are not known. */
const lastMoment = (summit: SummitDates) => datesOf(summit)?.ends ?? (summit.year ? endOfYear(summit.year) : 0);

function openUntil(now: number, link: Text, closes: number, deadline: RegistrationDates): Registration {
  const label = deadlineLabel(deadline);
  return link?.trim() && now < closes ? { state: "open", link: link.trim(), closes, deadlineLabel: label } : { state: "closed", deadlineLabel: label };
}

/** The same rules as for events: until the deadline, or without one until the first day is over. */
const ownClosing = (deadline: RegistrationDates, summit: SummitDates) => {
  const dates = datesOf(summit);
  return dates ? registrationCloses(deadline, dates) : Math.min(readDeadline(deadline) || lastMoment(summit), lastMoment(summit));
};

/**
 * How visitors register for a Summit. Exactly one place says it, chosen in the
 * CMS. When that place has nothing to say, nobody can register: an older link
 * from another place never takes over.
 */
export function registrationOf(summit: SummitDates & Pick<SummitRecord, "registration">, event: RegistrationEvent | null | undefined, now: number): Registration {
  const { link, source, ...deadline } = summit.registration ?? {};
  if (source !== "event" && source !== "summit") return { state: "none" };
  if (isStopped(summit.state)) return { state: "stopped" };
  if (source === "summit") return openUntil(now, link, ownClosing(deadline, summit), deadline);
  const dates = event && readDates(event);
  if (!dates || event.registration?.type !== "link") return { state: "unavailable" };
  return openUntil(now, event.registration.link, Math.min(registrationCloses(event.registration, dates), lastMoment(summit)), event.registration);
}

/** The same for one competition. It has a link of its own, or no registration. */
export function competitionRegistration(competition: RegistrationDates & { link?: Text }, summit: SummitDates, now: number): Registration {
  if (!competition.link?.trim()) return { state: "none" };
  if (isStopped(summit.state)) return { state: "stopped" };
  return openUntil(now, competition.link, ownClosing(competition, summit), competition);
}

/**
 * What a linked event's own page says about registration. `undefined` means that
 * the event decides by itself, as events without a Summit do.
 */
export function registrationForEvent(summits: (SummitDates & Pick<SummitRecord, "registration">)[], now: number): Registration | undefined {
  if (summits.some(({ state }) => isStopped(state))) return { state: "stopped" };
  const own = summits.find(({ registration }) => registration?.source === "summit");
  return own && registrationOf(own, null, now);
}

// ——— Programme ———

export type Slot = { from?: number; to?: number };
/** A session within its day, in minutes after midnight. */
export const slotOf = ({ end, start }: SessionTimes): Slot => ({ from: parseTime(start), to: parseTime(end) });

const overlap = (a: Slot, b: Slot) => {
  if (a.from === undefined || b.from === undefined) return false;
  return a.from === b.from || (a.from < (b.to ?? b.from) && b.from < (a.to ?? a.from));
};

/**
 * The programme by day. Within a day by time, and sessions without a time after
 * the others, in the order of the editor. Sessions without a day come last.
 */
export function programmeOf<T extends SessionTimes>(sessions: T[]): { day?: string; sessions: (T & { parallel: boolean })[] }[] {
  const days = new Map<string, T[]>();
  for (const session of sessions) {
    const day = dhakaDay(session.day) ?? "";
    days.set(day, [...(days.get(day) ?? []), session]);
  }
  return [...days]
    .sort(([a], [b]) => (a && b ? a.localeCompare(b) : a ? -1 : b ? 1 : 0))
    .map(([day, list]) => {
      const slots = new Map(list.map((session) => [session, slotOf(session)]));
      return {
        day: day || undefined,
        sessions: list
          .map((session, i) => ({ i, session, from: slots.get(session)!.from ?? Infinity }))
          .sort((a, b) => (a.from === b.from ? a.i - b.i : a.from - b.from))
          .map(({ session }) => ({ ...session, parallel: Boolean(day) && list.some((other) => other !== session && overlap(slots.get(session)!, slots.get(other)!)) })),
      };
    });
}

// ——— People ———

export type PersonUse = { path: string; list: "competitions" | "sessions"; row: number; title: string; person: string; role?: string };

/** Every place that names somebody from the list of people, by the identifier of their row there. */
export function personUses(summit: Pick<SummitRecord, "competitions" | "sessions">): PersonUse[] {
  const from = (list: PersonUse["list"], field: string, noun: string, rows: { title?: Text; people?: List<Participant> }[]) =>
    rows.flatMap(({ people, title }, row) =>
      (people ?? []).map(({ person, role }, i) => ({
        path: `${list}.${row}.${field}.${i}.person`,
        list,
        row,
        title: title?.trim() || `${noun} ${row + 1}`,
        person: person ?? "",
        role: list === "competitions" ? sessionRoles.judge : (sessionRoles[role as SessionRole] ?? sessionRoles.speaker),
      })),
    );
  return [
    ...from("sessions", "participants", "Session", (summit.sessions ?? []).map(({ participants, title }) => ({ title, people: participants }))),
    ...from("competitions", "judges", "Competition", (summit.competitions ?? []).map(({ judges, title }) => ({ title, people: judges }))),
  ];
}

/** Places that name somebody who is no longer in the list of people. */
export function lostPeople(summit: Pick<SummitRecord, "competitions" | "people" | "sessions">) {
  const known = new Set((summit.people ?? []).map(({ id }) => id));
  return personUses(summit).filter(({ person }) => !known.has(person));
}

// ——— What publishing needs ———

export type Problem = { path: string; label: string; message: string };

/** The Summit's introduction, whichever way it was written. */
export const isIntroduced = ({ introduction, summary }: Pick<SummitRecord, "introduction" | "summary">) => Boolean(summary?.trim() || articleText(introduction));

/** Whether the Summit itself has something to read, see or watch. Albums and publications are separate content, so they do not count here. */
export function hasOwnContent(summit: SummitRecord) {
  return Boolean(
    isIntroduced(summit) ||
      summit.people?.some(({ name }) => name?.trim()) ||
      summit.sessions?.some(({ title }) => title?.trim()) ||
      summit.competitions?.some(({ description, results, topic }) => topic?.trim() || description?.trim() || results?.length) ||
      summit.recordings?.some(({ video }) => videoId(video)) ||
      summit.documents?.length ||
      summit.photographs?.length,
  );
}

/** Set when a Summit is saved, so that lists and the dashboard never read the whole of it. */
export type SummitOutline = {
  people?: number | null;
  sessions?: number | null;
  results?: number | null;
  files?: number | null;
  introduced?: boolean | null;
  content?: boolean | null;
  lost?: number | null;
  copied?: number | null;
};
export const outlineOf = (summit: SummitRecord, files: number) => ({
  people: summit.people?.length ?? 0,
  sessions: summit.sessions?.length ?? 0,
  results: (summit.competitions ?? []).reduce((sum, { results }) => sum + (results?.length ?? 0), 0),
  files,
  introduced: isIntroduced(summit),
  content: hasOwnContent(summit),
  lost: lostPeople(summit).length,
  copied: (summit.people ?? []).filter(({ copiedFrom }) => copiedFrom).length,
});

type Checked = SummitDates & { number?: number | null; notice?: Text; outline: Pick<SummitOutline, "content" | "introduced"> };

/**
 * What publishing still needs. Theme, dates and places of an older Summit are
 * never required, because nobody should have to guess them. `linked`: a photo
 * album or a publication that visitors can open.
 */
export function missingFromSummit({ outline, ...summit }: Checked, linked: boolean, now: number): Problem[] {
  const missing: Problem[] = [];
  const need = (path: string, label: string, message: string) => missing.push({ path, label, message });
  if (!isSummitNumber(summit.number)) need("number", "Number", "Enter which Summit this is, such as 5");
  if (!isSummitYear(summit.year)) need("year", "Year", "Enter the year, such as 2024");
  if (isStopped(summit.state)) {
    if (!summit.notice?.trim()) need("notice", "Notice to visitors", `Tell visitors that this Summit is ${summit.state}`);
    return missing;
  }
  const undated = !datesOf(summit);
  const past = phaseOf(summit, now) === "past";
  if (summit.year && undated && !past && !summit.datesToBeAnnounced) need("startDate", "First day", "Enter the dates, or tick “Dates still to be announced”");
  if (summit.datesToBeAnnounced && past) need("datesToBeAnnounced", "Dates still to be announced", "This year is over. Enter the dates, or remove the tick if they are not known");
  if (undated && !past) {
    if (!outline.introduced) need("summary", "Introduction", "Write a short introduction. While there are no dates, it is what visitors come to read");
  } else if (!outline.content && !linked) {
    need("summary", "Something to read or see", "Add an introduction, or a person, session, result, recording, PDF or photograph. A photo album or a publication counts once it is published itself");
  }
  return missing;
}

// ——— Warnings ———

/** What looks wrong but can be right, so it never stops anybody. */
export function dateWarnings(summit: SummitRecord, now: number): string[] {
  const dates = datesOf(summit);
  const warnings: string[] = [];
  if (summit.year && dates && !dates.firstDay.startsWith(String(summit.year)) && !dates.lastDay.startsWith(String(summit.year))) {
    warnings.push(`The dates are in ${dates.firstDay.slice(0, 4)}, but the year is ${summit.year}.`);
  }
  if (summit.year && !dates && !summit.datesToBeAnnounced && !isStopped(summit.state) && now >= endOfYear(summit.year - 1) && now < endOfYear(summit.year)) {
    warnings.push("There are no dates, so the website regards this Summit as over. Enter them, or tick “Dates still to be announced”.");
  }
  if (dates && !summit.endDate && now < dates.ends + 30 * DAY) warnings.push("The last day is not entered. The website regards the Summit as over after its first day.");
  if (dates) {
    const outside = (summit.sessions ?? []).filter(({ day }) => {
      const own = dhakaDay(day);
      return own && (own < dates.firstDay || (summit.endDate && own > dates.lastDay));
    });
    if (outside.length) warnings.push(`${outside.length === 1 ? `“${outside[0].title?.trim() || "A session"}” is` : `${outside.length} sessions are`} outside the dates of the Summit.`);
  }
  return warnings;
}

type LinkedEvent = RegistrationEvent & { title?: Text; venue?: Text; published: boolean };
/** Where the Summit and its linked event contradict each other. The Summit's own page always follows the Summit. */
export function eventWarnings(summit: SummitRecord & { venues?: List<{ name?: Text }> }, event: LinkedEvent): string[] {
  const warnings: string[] = [];
  const source = summit.registration?.source;
  const own = datesOf(summit);
  const theirs = readDates(event);
  if (!event.published) {
    warnings.push(`The event is not published, so it is not linked for visitors${source === "event" ? ", and nobody can register" : ""}.`);
  }
  if (own && theirs && (own.firstDay !== theirs.firstDay || (summit.endDate && own.lastDay !== theirs.lastDay))) {
    warnings.push(`The event is on ${dayLabel(theirs.firstDay, theirs.lastDay)}. This page shows the dates of the Summit.`);
  }
  const places = (summit.venues ?? []).flatMap(({ name }) => (name?.trim() ? [name.trim().toLowerCase()] : []));
  const venue = event.venue?.trim();
  if (venue && places.length && !places.some((place) => place.includes(venue.toLowerCase()) || venue.toLowerCase().includes(place))) {
    warnings.push(`The event names another place, “${venue}”.`);
  }
  const takes = event.registration?.type === "link";
  if (source === "event" && !takes) warnings.push("The event has no registration link, so nobody can register.");
  if (source !== "event" && takes && !isStopped(summit.state)) {
    warnings.push(
      source === "summit"
        ? "The event has a registration link of its own. Once this Summit is published, the event’s page uses the one entered here instead."
        : "The event still takes registrations, although this Summit says that there is none.",
    );
  }
  if (isStopped(summit.state) && event.published) warnings.push(`The event’s page stays, without registration and without its link to join online, while this Summit is published as ${summit.state}. Correct the event as well.`);
  return warnings;
}
