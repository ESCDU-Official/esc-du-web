/** The years of a committee. A term may last one year, several, or less than one. */
export type Term = { startYear?: number | null; endYear?: number | null };

/** "2025–26", "2020–22", "1999–2000" or "2024". Nothing while a year is missing. */
export function termLabel({ endYear, startYear }: Term) {
  if (!startYear || !endYear) return undefined;
  if (startYear === endYear) return String(startYear);
  const short = Math.floor(startYear / 100) === Math.floor(endYear / 100);
  return `${startYear}–${short ? String(endYear).slice(-2) : endYear}`;
}

/** The order of the Hall of Fame: by start, then by end. */
export const compareTerms = (a: Term, b: Term) =>
  (a.startYear ?? 0) - (b.startYear ?? 0) || (a.endYear ?? 0) - (b.endYear ?? 0);

/** The address of a term, with ASCII only: "2025-26". */
export const termAddress = (term: Term) => termLabel(term)?.replace("–", "-");

/** Names may be in either script within one committee, so each text is looked at by itself. */
export const languageOf = (text: string | null | undefined) => (/[\u0980-\u09ff]/.test(text ?? "") ? "bn" : undefined);
