"use client";

import { useAllFormFields, useDocumentInfo, useFormFields, useRowLabel } from "@payloadcms/ui";
import { useMemo } from "react";
import { citationProblem, readingMinutes } from "../../content/blog";
import { defaultTitle, editionAddress, missingFromEdition, sourcesOf } from "../../content/digest";
import { readingAddress } from "../../cms/validate";
import { useSaveAfterRefusal } from "./use-refused";

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length).trimEnd()} …` : text);

/** "2. Border Clashes in Venezuela, by Nabila Sample", so that a closed row says what is in it. */
export function DigestArticleTitle() {
  const { data, path, rowNumber } = useRowLabel<{ authors?: string; title?: string }>();
  const body = useFormFields(([fields]) => fields[`${path}.body`]?.value);
  const empty = useMemo(() => !readingMinutes(body), [body]);
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {cut(data?.title || "New article", 90)}
      {data?.authors && `, by ${cut(data.authors, 60)}`}
      {empty && <span className="escdu-muted"> (no text yet)</span>}
    </span>
  );
}

/** Under the title: the one that the edition has without it. */
export function SuggestedTitle() {
  const suggestion = useFormFields(([fields]) =>
    defaultTitle({ edition: fields.edition?.value, language: fields.language?.value, month: fields.month?.value as string, year: Number(fields.year?.value) }),
  );
  return <p className="escdu-count">{suggestion ? `Suggested: ${suggestion}` : "Choose the month and the year to see the suggested title."}</p>;
}

/** From what is in the form now: the address, what visitors can watch and read, and what publishing still needs. */
export function DigestPlace() {
  const { hasPublishedDoc } = useDocumentInfo();
  const [fields] = useAllFormFields();
  useSaveAfterRefusal();
  const value = (name: string) => fields[name]?.value;
  const text = (name: string) => (typeof value(name) === "string" ? (value(name) as string).trim() : "");

  const articles = (fields.articles?.rows ?? []).map((_, i) => ({ body: value(`articles.${i}.body`), listed: fields[`articles.${i}.references`]?.rows?.length ?? 0 }));
  const withText = articles.filter(({ body }) => readingMinutes(body)).length;
  const link = text("readingLink");
  const edition = {
    edition: value("edition"),
    language: value("language"),
    month: value("month") as string,
    pdf: value("pdf"),
    readingLink: readingAddress(link) === true ? link : "",
    video: text("video"),
    written: withText,
    year: Number(value("year")) || null,
  };
  const address = editionAddress(edition);
  const sources = sourcesOf(edition);
  const missing = [
    ...missingFromEdition(edition),
    ...(withText < articles.length ? [`the text of ${articles.length - withText === 1 ? "one article" : `${articles.length - withText} articles`}`] : []),
  ];
  const citations = articles.flatMap(({ body, listed }, i) => {
    const problem = citationProblem(body, listed, "with it");
    return problem ? [`Article ${i + 1}: ${problem}.`] : [];
  });
  const saved = fields.slug?.initialValue;
  const moves = hasPublishedDoc && address && typeof saved === "string" && /^\d/.test(saved) && saved !== address;

  return (
    <section className="escdu-uses" aria-labelledby="escdu-place">
      <h3 id="escdu-place">On the website</h3>
      <p className="escdu-address">{address ? `/monthly-digest/${address}` : "Choose the month and the year to see the page address."}</p>
      {moves && <p>The address follows the correction. The old one, /monthly-digest/{saved}, will lead here.</p>}
      <p>
        <strong>Visitors get:</strong> {sources.join(", ") || "nothing to watch or read yet"}
      </p>
      {missing.length > 0 && (
        <p>
          <strong>Before publishing, add:</strong> {missing.join("; ")}
        </p>
      )}
      {citations.map((problem) => (
        <p key={problem}>
          <strong>Citations:</strong> {problem}
        </p>
      ))}
      {Boolean(value("incomplete")) && (
        <p>
          <strong>Marked as incomplete.</strong> It cannot be published until you remove the mark below.
        </p>
      )}
    </section>
  );
}
