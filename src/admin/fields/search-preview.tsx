"use client";

import { useFormFields } from "@payloadcms/ui";
import { editionAddress, editionDescription, editionTitle } from "@/content/digest";
import { issueAddress, issueTitle } from "@/content/publications";
import { site } from "@/content/site";
import { summitAddress, summitTitle } from "@/content/summits";

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length).trimEnd()} …` : text);

/**
 * Roughly how the page appears among search results, from what is typed so far.
 * A page that is not in a list has a fixed `title`, and says which field is its `summary`.
 */
export function SearchPreview({ section, summary = "summary", title }: { section: string; summary?: string; title?: string }) {
  const text = useFormFields(([fields]) => {
    const read = (path: string) => String(fields[path]?.value ?? "").trim();
    // A publication is named after its series and volume.
    const issue = { series: read("series"), theme: read("theme"), volume: Number(read("volume")) || null };
    // An edition of the Digest is named after its month, unless it has a title of its own.
    const edition = {
      customTitle: read("customTitle"),
      edition: read("edition"),
      language: read("language"),
      month: read("month"),
      pdf: read("pdf"),
      readingLink: read("readingLink"),
      video: read("video"),
      year: Number(read("year")) || null,
    };
    // A Summit is named after its number.
    const summit = section === "summits" && !title ? { number: Number(read("number")) || null, year: Number(read("year")) || null } : {};
    return {
      title: read("seo.title") || summitTitle(summit) || issueTitle(issue) || editionTitle(edition) || title || read("title"),
      description: read("seo.description") || read(summary) || (section === "monthly-digest" && editionDescription(edition)),
      slug: issueAddress(issue)?.replace("/", " › ") || editionAddress(edition) || summitAddress(summit) || read("slug"),
    };
  });

  return (
    <section className="escdu-search-preview" aria-label="Search result preview">
      <p className="escdu-search-preview__label">Search result preview</p>
      <div className="escdu-search-preview__result">
        <p className="escdu-search-preview__site">
          {site.shortName} <span>› {section}{title ? "" : ` › ${text.slug || "…"}`}</span>
        </p>
        <p className="escdu-search-preview__title">
          {text.title ? cut(`${text.title} | ${site.shortName}`, 62) : "Add a title to see the preview"}
        </p>
        <p className="escdu-search-preview__text">
          {text.description ? cut(text.description, 160) : "Add a summary or a search description."}
        </p>
      </div>
      <p className="escdu-search-preview__note">An approximation. Search engines may choose different text.</p>
    </section>
  );
}
