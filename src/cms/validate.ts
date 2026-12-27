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

/** A link that visitors can open to read a publication. Anyone must be able to open it, and it must not expire. */
export const readingAddress = (value: string | null | undefined) => {
  const valid = webAddress(value);
  if (!value || valid !== true) return valid;
  if (value.length > 500) return "This address is too long. Up to 500 characters";
  const { hostname, password, searchParams, username } = parse(value)!;
  if (username || password) return "This link contains a user name or password. Use a link that anyone can open";
  if (!hostname.includes(".") || /^[\d.]+$|^\[|\.(local|internal|test|localhost)$/.test(hostname)) return "This address does not work on the internet";
  if ([...searchParams.keys()].some((name) => /^(x-amz-signature|x-goog-signature|token|signature)$/i.test(name))) {
    return "This link stops working after a while. Upload the PDF, or use a permanent link";
  }
  return true;
};

/** A web address, an email link, or a page on this website. */
export const linkAddress = (value: string | null | undefined) =>
  !value ||
  /^\/(?![/\\])/.test(value) ||
  ["https:", "mailto:"].includes(parse(value)?.protocol ?? "") ||
  "Enter a web address (https://…), an email link (mailto:…) or a page on this website (/contact)";
