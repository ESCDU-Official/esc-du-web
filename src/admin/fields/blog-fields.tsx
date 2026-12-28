"use client";

import { useAllFormFields, useConfig, useForm, useFormFields, useFormModified, useFormProcessing, useFormSubmitted, useRowLabel } from "@payloadcms/ui";
import { useEffect, useMemo, useState } from "react";
import { citationProblem, missingFromArticle, readingMinutes } from "../../content/blog";

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length).trimEnd()} …` : text);

/** "2. Banerjee and Duflo, Poor Economics", so that a citation's number can be found. */
export function ReferenceTitle() {
  const { data, rowNumber } = useRowLabel<{ text?: string; url?: string }>();
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {cut(data?.text || data?.url || "New reference", 90)}
    </span>
  );
}

/** How a note and a citation look inside the text while it is written. */
export function NoteLabel() {
  const text = useFormFields(([fields]) => fields.text?.value);
  return <span>Note{typeof text === "string" && text ? `: ${cut(text, 24)}` : ""}</span>;
}
export function CitationLabel() {
  const reference = useFormFields(([fields]) => fields.reference?.value);
  return <span>[{Number(reference) || "?"}]</span>;
}

/** From what is in the form now: the address, the reading time, and what publishing still needs. */
export function ArticlePlace() {
  const [fields] = useAllFormFields();
  const { setModified } = useForm();
  const modified = useFormModified();
  const processing = useFormProcessing();
  const refused = useFormSubmitted() && !processing;
  // After publishing is refused, Payload takes the form for saved and disables "Save Draft".
  useEffect(() => {
    if (refused && !modified) setModified(true);
  }, [modified, refused, setModified]);
  const text = (name: string) => (typeof fields[name]?.value === "string" ? (fields[name].value as string) : "");
  const body = fields.body?.value;
  const minutes = useMemo(() => readingMinutes(body), [body]);
  const slug = text("slug");
  const listed = fields.references?.rows?.length ?? 0;
  const citation = useMemo(() => citationProblem(body, listed), [body, listed]);
  const missing = missingFromArticle({
    title: text("title"),
    summary: text("summary"),
    minutes,
    publicationDate: text("publicationDate"),
    slug,
    authors: (fields.authors?.rows ?? []).map((_, i) => ({ name: text(`authors.${i}.name`) })),
  });

  return (
    <section className="escdu-uses" aria-labelledby="escdu-place">
      <h3 id="escdu-place">On the website</h3>
      <p className="escdu-address">/blog/{slug || "…"}</p>
      <p>
        <strong>Reading time:</strong> {minutes ? `about ${minutes} ${minutes === 1 ? "minute" : "minutes"}` : "no text yet"}
      </p>
      {missing.length > 0 && (
        <p>
          <strong>Before publishing, add:</strong> {missing.join(", ")}
        </p>
      )}
      {citation && (
        <p>
          <strong>Citations:</strong> {citation}.
        </p>
      )}
      {Boolean(fields.incomplete?.value) && (
        <p>
          <strong>Marked as incomplete.</strong> It cannot be published until you remove the mark below.
        </p>
      )}
    </section>
  );
}

/** Which article leads the Blog at the moment. */
export function LeadNote() {
  const { config } = useConfig();
  const [lead, setLead] = useState<{ marked: boolean; title: string } | null>(null);

  useEffect(() => {
    let open = true;
    const latest = async (marked: boolean) => {
      const query = new URLSearchParams({ depth: "0", limit: "1", sort: "-publicationDate,-createdAt", "select[title]": "true", "where[_status][equals]": "published" });
      if (marked) query.set("where[featured][equals]", "true");
      const response = await fetch(`${config.routes.api}/blog?${query}`, { credentials: "include" });
      const title: unknown = response.ok ? (await response.json()).docs?.[0]?.title : undefined;
      return typeof title === "string" ? { marked, title } : null;
    };
    latest(true)
      .then((found) => found ?? latest(false))
      .then((found) => open && setLead(found))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [config.routes.api]);

  if (!lead) return null;
  return (
    <p className="escdu-count escdu-lead">
      Leading now: {cut(lead.title, 70)}
      {!lead.marked && ", because it is the latest"}
    </p>
  );
}
