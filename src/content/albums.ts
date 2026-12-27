import { dayLabel, dhakaDay } from "../lib/event-times";

/**
 * The most photographs one album can hold. Publishing makes every new photograph
 * public in the same database transaction, about eight queries each, and MongoDB
 * ends a transaction after 60 seconds. This leaves room for a distant database.
 */
export const ALBUM_LIMIT = 40;

type Dates = { date?: string | null; year?: number | null };

/** The year an album belongs to: that of its date when the day is known. */
export const albumYear = ({ date, year }: Dates) => Number(dhakaDay(date)?.slice(0, 4)) || year || undefined;

/** "14 November 2022", or only "2019". */
export function albumDate({ date, year }: Dates) {
  const day = dhakaDay(date);
  return day ? dayLabel(day) : year ? String(year) : undefined;
}

export const countPhotographs = (count: number) => (count === 1 ? "1 photograph" : `${count} photographs`);
