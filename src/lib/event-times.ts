/*
 * The dates of an event, for the CMS, the website's server and the browser.
 *
 * Everything is Dhaka time, whatever the clock of the server or the visitor.
 * Dhaka is UTC+6 all year, so no time zone library is needed, and the server and
 * the browser can never format a date differently.
 *
 * STATUS
 * - Upcoming until the start. Without a time, an event starts when its day does.
 * - Ongoing until the end. Without an end time, it ends when its last day does.
 *   Without an end date, the first day is also the last.
 * - Past from then on.
 *
 * REGISTRATION is separate, and only exists for events with a registration link.
 * - It closes at the deadline. A deadline without a time lasts that whole day.
 * - Without a deadline it closes when the event starts, or, if the start time is
 *   not known, when the first day ends.
 * - It never stays open after the event has ended.
 */

export type EventStatus = "upcoming" | "ongoing" | "past";
/** In milliseconds. `allDay`: a single day without a start time. */
export type EventSpan = { starts: number; ends: number; allDay?: boolean };

type Text = string | null | undefined;
export type EventDates = {
  startDate?: Text;
  endDate?: Text;
  startTime?: Text;
  endTime?: Text;
  timeToBeAnnounced?: boolean | null;
};
export type RegistrationDates = { deadline?: Text; deadlineTime?: Text };

const MINUTE = 60_000;
const DAY = 24 * 60;
const DHAKA = 6 * 60 * MINUTE;
const MONTHS = "January February March April May June July August September October November December".split(" ");

/** The Dhaka day of a moment, as "2027-01-21". */
export function dhakaDay(date: Text | number) {
  const time = date ? new Date(date).getTime() : NaN;
  return Number.isNaN(time) ? undefined : new Date(time + DHAKA).toISOString().slice(0, 10);
}
/** The moment that is so many minutes into a Dhaka day. */
const moment = (day: string, minutes: number) => Date.parse(day) - DHAKA + minutes * MINUTE;

/** Minutes after midnight for "3:30 PM", "3pm" or "15:30". Nothing for other text, or for "3:30", which could be either. */
export function parseTime(text: Text) {
  const match = /^(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?\.?(?:m\.?)?$/i.exec(text?.trim() ?? "");
  if (!match) return undefined;
  const [, h, m = "0", half] = match;
  const hours = Number(h);
  const minutes = Number(m);
  if (minutes > 59 || hours > 23) return undefined;
  if (half) return hours < 1 || hours > 12 ? undefined : ((hours % 12) + (half.toLowerCase() === "p" ? 12 : 0)) * 60 + minutes;
  return match[2] && (hours === 0 || hours > 12) ? hours * 60 + minutes : undefined;
}
export const formatTime = (minutes: number) =>
  `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${minutes < DAY / 2 ? "AM" : "PM"}`;

/** What was entered, read once. Nothing without a start date, as in an unfinished draft. */
export function readDates(event: EventDates) {
  const firstDay = dhakaDay(event.startDate);
  if (!firstDay) return undefined;
  const lastDay = dhakaDay(event.endDate) ?? firstDay;
  const startTime = event.timeToBeAnnounced ? undefined : parseTime(event.startTime);
  const endTime = event.timeToBeAnnounced ? undefined : parseTime(event.endTime);
  return {
    firstDay,
    lastDay,
    startTime,
    endTime,
    starts: moment(firstDay, startTime ?? 0),
    ends: moment(lastDay, endTime ?? DAY),
    allDay: firstDay === lastDay && startTime === undefined,
  };
}
type Dates = NonNullable<ReturnType<typeof readDates>>;

/** The deadline exactly as entered, before the rules above are applied. */
export function readDeadline({ deadline, deadlineTime }: RegistrationDates) {
  const day = dhakaDay(deadline);
  return day && moment(day, parseTime(deadlineTime) ?? DAY);
}

export function registrationCloses(event: RegistrationDates, dates: Dates) {
  const withoutDeadline = dates.startTime === undefined ? moment(dates.firstDay, DAY) : dates.starts;
  return Math.min(readDeadline(event) || withoutDeadline, dates.ends);
}

export const statusAt = (now: number, { ends, starts }: EventSpan): EventStatus =>
  now < starts ? "upcoming" : now < ends ? "ongoing" : "past";

export const statusLabel = (status: EventStatus, span?: EventSpan) =>
  status === "upcoming" ? "Upcoming" : status === "past" ? "Past" : span?.allDay ? "Today" : "Ongoing";

/** For the date block on cards: 21, Jan, 2027. */
export function dateParts(date: string) {
  const [year, month, day] = (dhakaDay(date) ?? "").split("-");
  return { day, month: (MONTHS[Number(month) - 1] ?? "").slice(0, 3), year };
}

/** "21 January 2027", "21–23 January 2027" or "30 January – 2 February 2027". */
export function dayLabel(firstDay: string, lastDay = firstDay) {
  const [y1, m1, d1] = firstDay.split("-").map(Number);
  const [y2, m2, d2] = lastDay.split("-").map(Number);
  const end = `${d2} ${MONTHS[m2 - 1]} ${y2}`;
  if (firstDay === lastDay) return end;
  if (y1 !== y2) return `${d1} ${MONTHS[m1 - 1]} ${y1} – ${end}`;
  return m1 === m2 ? `${d1}–${end}` : `${d1} ${MONTHS[m1 - 1]} – ${end}`;
}

/** "3:00 PM – 5:00 PM". Nothing when no time was given. */
export function timeLabel({ endTime, firstDay, lastDay, startTime }: Dates) {
  if (startTime === undefined) return undefined;
  const start = formatTime(startTime);
  if (firstDay === lastDay) return endTime === undefined ? start : `${start} – ${formatTime(endTime)}`;
  return `Starts ${start}${endTime === undefined ? "" : `, ends ${formatTime(endTime)}`}`;
}

export function deadlineLabel({ deadline, deadlineTime }: RegistrationDates) {
  const day = dhakaDay(deadline);
  const time = parseTime(deadlineTime);
  return day && dayLabel(day) + (time === undefined ? "" : `, ${formatTime(time)}`);
}

/** For <time>: the day, or the exact moment when it is known. */
export const machineDate = ({ firstDay, startTime }: Dates) =>
  startTime === undefined
    ? firstDay
    : `${firstDay}T${String(Math.floor(startTime / 60)).padStart(2, "0")}:${String(startTime % 60).padStart(2, "0")}:00+06:00`;
