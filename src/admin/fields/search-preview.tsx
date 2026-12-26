"use client";

import { useFormFields } from "@payloadcms/ui";
import { site } from "@/content/site";

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length).trimEnd()} …` : text);

/** Roughly how the page appears among search results, from what is typed so far. */
export function SearchPreview({ section }: { section: string }) {
  const text = useFormFields(([fields]) => {
    const read = (path: string) => String(fields[path]?.value ?? "").trim();
    return {
      title: read("seo.title") || read("title"),
      description: read("seo.description") || read("summary"),
      slug: read("slug"),
    };
  });

  return (
    <section className="escdu-search-preview" aria-label="Search result preview">
      <p className="escdu-search-preview__label">Search result preview</p>
      <div className="escdu-search-preview__result">
        <p className="escdu-search-preview__site">
          {site.shortName} <span>› {section} › {text.slug || "…"}</span>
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
