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

/**
 * Stops contact details from being published in running text, where they are
 * forgotten when they change. The old website's texts hold several. They belong
 * in Site Settings, the one place that every page reads them from.
 */
export const keepContactDetailsOut: GlobalBeforeChangeHook = ({ data, global, originalDoc, req }) => {
  if (data._status !== "published") return data;
  const errors = [...textsIn({ ...originalDoc, ...data })].flatMap(({ path, text }) => {
    const found = /escdu\.org/i.test(text)
      ? "escdu.org, which no longer belongs to the Center"
      : EMAIL.test(text)
        ? "an email address"
        : PHONE.test(text) && !NOT_PROSE.test(text)
          ? "a phone number"
          : null;
    return found ? [{ path, message: `This contains ${found}. Contact details belong in Site Settings.` }] : [];
  });
  const once = errors.filter(({ path }, i) => errors.findIndex((error) => error.path === path) === i);
  if (once.length) throw new ValidationError({ errors: once, global: global.slug, req }, req.t);
  return data;
};
