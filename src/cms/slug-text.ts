/** "Call for Papers, 2027" → "call-for-papers-2027". Letters outside a–z are dropped. */
export const toSlug = (text: unknown) =>
  String(text ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");

/** Bangla titles leave little or nothing behind, so those fall back to "announcement-2027-01-15", or "album-2019" when only the year is known. */
export function suggestSlug(title: unknown, date: unknown, fallback: string) {
  const slug = toSlug(title);
  if (/[a-z]{3}/.test(slug)) return slug;
  if (typeof date === "number") return `${fallback}-${date}`;
  const day = new Date(typeof date === "string" ? date : Date.now());
  const valid = Number.isNaN(day.getTime()) ? new Date() : day;
  return `${fallback}-${valid.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })}`;
}
