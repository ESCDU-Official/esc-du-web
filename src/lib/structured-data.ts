import { site } from "@/content/site";
import { siteUrl } from "./site-url";

/** For a <script type="application/ld+json">. The text comes from the CMS, so it must not be able to close the script. */
export const jsonLd = (data: Record<string, unknown>) => JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");

/** The Center, as the publisher or organizer of something. */
export const center = { "@type": "Organization", name: `${site.name}, ${site.university}`, url: siteUrl };
