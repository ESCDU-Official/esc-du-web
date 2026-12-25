const parse = (value: string) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

/** A full web address. Refuses anything else, such as "javascript:" links. */
export const webAddress = (value: string | null | undefined) =>
  !value || parse(value)?.protocol === "https:" || "Enter a full web address that starts with https://";

/** A web address, an email link, or a page on this website. */
export const linkAddress = (value: string | null | undefined) =>
  !value ||
  /^\/(?![/\\])/.test(value) ||
  ["https:", "mailto:"].includes(parse(value)?.protocol ?? "") ||
  "Enter a web address (https://…), an email link (mailto:…) or a page on this website (/contact)";
