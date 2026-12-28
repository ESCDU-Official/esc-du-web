import { ValidationError, type GlobalBeforeChangeHook } from "payload";

const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i;
/** Bangladeshi mobile numbers, however they are spaced, in either script. */
const PHONE = /(?<![\d০-৯])(?:\+?(?:88|৮৮)[\s-]?)?[0০][\s-]?[1১][3-9৩-৯](?:[\s-]?[\d০-৯]){8}(?![\d০-৯])/;

/** Record IDs and web addresses can hold a run of digits that only looks like a phone number. */
const NOT_PROSE = /^([a-f\d]{24}|https:\/\/\S+)$/i;

/** Every text in `data` with the path of its field. A formatted text counts as one field. */
function* textsIn(data: unknown, path = "", inRichText = false): Generator<{ path: string; text: string }> {
  if (typeof data === "string") yield { path, text: data };
  if (typeof data !== "object" || data === null) return;
  const rich = inRichText || "root" in data;
  for (const [key, value] of Object.entries(data)) yield* textsIn(value, rich ? path : path ? `${path}.${key}` : key, rich);
}

/** Every contact detail in `data`, once for each field. */
export function contactDetailsIn(data: unknown) {
  const found = new Map<string, string>();
  for (const { path, text } of textsIn(data)) {
    const detail = /escdu\.org/i.test(text)
      ? "escdu.org, which no longer belongs to the Center"
      : EMAIL.test(text)
        ? "an email address"
        : PHONE.test(text) && !NOT_PROSE.test(text)
          ? "a phone number"
          : null;
    if (detail && !found.has(path)) found.set(path, detail);
  }
  return [...found].map(([path, detail]) => ({ path, detail }));
}

const LONG_NUMBER = /[\d০-৯]{5,}/;
const STUDENT_ID = /(?:\b(?:roll|student id|reg(?:istration)?\.?)|রোল|রেজি|আইডি)[^\d০-৯]{0,15}[\d০-৯]/i;
/** Every list of people in `data` that holds a number which could identify a student. A session such as 2021-22 is fine. */
export const studentNumbersIn = (data: unknown) =>
  [...textsIn(data)].flatMap(({ path, text }) => (!NOT_PROSE.test(text) && (LONG_NUMBER.test(text) || STUDENT_ID.test(text)) ? [path] : []));

/**
 * Stops contact details from being published in running text, where they are
 * forgotten when they change. The old website's texts hold several. They belong
 * in Site Settings, the one place that every page reads them from.
 */
export const keepContactDetailsOut: GlobalBeforeChangeHook = ({ data, global, originalDoc, req }) => {
  if (data._status !== "published") return data;
  const errors = contactDetailsIn({ ...originalDoc, ...data }).map(({ detail, path }) => ({
    path,
    message: `This contains ${detail}. Contact details belong in Site Settings.`,
  }));
  if (errors.length) throw new ValidationError({ errors, global: global.slug, req }, req.t);
  return data;
};
