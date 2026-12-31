const parse = (value: string) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

/** The Center's former address. It now leads to unrelated websites, so nothing may link to it. */
const FORMER_SITE = /(^|\.)escdu\.org\.?$/i;
const leadsToFormerSite = (value: string) => FORMER_SITE.test(parse(value)?.hostname ?? "");
const formerSiteMessage = "escdu.org no longer belongs to the Center and leads to unrelated websites. Use another address";

/** A full web address. Refuses anything else, such as "javascript:" links. */
export const webAddress = (value: string | null | undefined) => {
  if (!value) return true;
  if (parse(value)?.protocol !== "https:") return "Enter a full web address that starts with https://";
  return !leadsToFormerSite(value) || formerSiteMessage;
};

/** The page of a source. Older sources are often only at an http address, which is safe to link to. */
export const sourceAddress = (value: string | null | undefined) => {
  if (!value) return true;
  if (!["http:", "https:"].includes(parse(value)?.protocol ?? "")) return "Enter a full web address that starts with https:// or http://";
  return !leadsToFormerSite(value) || formerSiteMessage;
};

const lasting = (rule: (value: string | null | undefined) => string | true) => (value: string | null | undefined) => {
  const valid = rule(value);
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
/** A link that visitors can open to read a publication. Anyone must be able to open it, and it must not expire. */
export const readingAddress = lasting(webAddress);
/** The same for a resource, which can also be on an older website without https. */
export const resourceLink = lasting(sourceAddress);

/** A web address, an email link, or a page on this website. */
export const linkAddress = (value: string | null | undefined) => {
  if (!value || /^\/(?![/\\])/.test(value)) return true;
  if (!["https:", "mailto:"].includes(parse(value)?.protocol ?? "")) {
    return "Enter a web address (https://…), an email link (mailto:…) or a page on this website (/contact)";
  }
  return !leadsToFormerSite(value) || formerSiteMessage;
};

/** For the day on which something was checked. */
export const notInTheFuture = (value: unknown) => {
  const day = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  return day(new Date(value as string)) <= day(new Date()) || "This day is still to come";
};
