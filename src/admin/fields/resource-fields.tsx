"use client";

import { useAllFormFields, useConfig, useDocumentInfo, useField, useFormFields, useRowLabel } from "@payloadcms/ui";
import { useEffect, useState } from "react";
import type { Found } from "../../cms/resource-check";
import { previewUrl } from "../../cms/preview-url";
import { resourceLink } from "../../cms/validate";
import { isResourceSection, keptAside, missingFromResource, resourceAddress, resourceSections, rightsChoices, rightsConfirmed, type Rights } from "../../content/resources";
import { useSaveAfterRefusal } from "./use-refused";

/** Which of the three pages is meant for what. */
export function SectionRule() {
  const { value } = useField<string>();
  return (
    <div className="field-description">
      {isResourceSection(value)
        ? resourceSections[value].rule
        : Object.values(resourceSections).map(({ label, rule }) => (
            <p key={label} className="escdu-count">
              <strong>{label}:</strong> {rule}
            </p>
          ))}
    </div>
  );
}

export function RightsNote() {
  const { value } = useField<string>();
  const choice = value && Object.hasOwn(rightsChoices, value) ? rightsChoices[value as Rights] : null;
  return <p className="escdu-count">{choice ? choice.note : "Answer this to add a PDF. For a link alone it can stay empty."}</p>;
}

/** "2. Nadia Sample, University of Dhaka" */
export function AuthorTitle() {
  const { data, rowNumber } = useRowLabel<{ affiliation?: string; name?: string }>();
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {[data?.name, data?.affiliation].filter(Boolean).join(", ") || "New author"}
    </span>
  );
}

const PAUSE = 600;
const idOf = (value: unknown) => (value && typeof value === "object" && "id" in value ? value.id : value);

/** An http address is accepted, but asked about. It is never changed by itself, because some old websites have no https. */
export function HttpNote() {
  const { value } = useField<string>({ path: "link" });
  const link = (value ?? "").trim();
  const old = /^http:/i.test(link) && resourceLink(link) === true;
  const secure = old ? link.replace(/^http:/i, "https:") : "";
  return (
    <div role="status">
      {old && (
        <div className="escdu-notice escdu-alike">
          <p>
            <strong>This address starts with http, not https.</strong> It can be saved and published. If the same page also{" "}
            <a href={secure} target="_blank" rel="noopener noreferrer">
              opens with https
            </a>
            , enter that address instead.
          </p>
        </div>
      )}
    </div>
  );
}

/** Under the title, the PDF, the link and the ISBN: entries that may be the same thing. */
export function LookAlikes({ by, collection = "resources" }: { by: "isbn" | "link" | "pdf" | "title"; collection?: "books" | "resources" }) {
  const { config } = useConfig();
  const { id } = useDocumentInfo();
  const { value } = useField({ path: by });
  const asked = String(idOf(value) ?? "").trim();
  const [answer, setAnswer] = useState<{ asked: string; found: Found[] }>({ asked: "", found: [] });

  useEffect(() => {
    if (!asked) return;
    const stop = new AbortController();
    const later = setTimeout(() => {
      fetch(`${config.routes.api}/${collection}/look-alikes`, {
        body: JSON.stringify({ id, [by]: asked }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST",
        signal: stop.signal,
      })
        .then((response) => (response.ok ? response.json() : { found: [] }))
        .then(({ found }) => setAnswer({ asked, found }))
        .catch(() => {});
    }, PAUSE);
    return () => {
      clearTimeout(later);
      stop.abort();
    };
  }, [asked, by, collection, config.routes.api, id]);

  const found = asked && answer.asked === asked ? answer.found : [];
  const same = found.some(({ kind }) => kind === "same");
  const noun = { isbn: "ISBN", link: "link", pdf: "PDF", title: "title" }[by];
  return (
    <div role="status">
      {found.length > 0 && (
        <div className="escdu-notice escdu-alike">
          <p>
            <strong>{same ? `This ${noun} is already in use, so it cannot be saved here again:` : by === "title" ? "Is it one of these? The titles are almost the same:" : `This ${noun} is already on the website:`}</strong>
          </p>
          <ul>
            {found.map(({ href, title, where }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener">
                  {title}
                </a>{" "}
                <span className="escdu-muted">{where}</span>
              </li>
            ))}
          </ul>
          <p>{same ? "Open that one instead, or use another." : collection === "books" ? "If it is the same edition, do not enter it a second time. Another edition is an entry of its own: simply go on." : "If it is the same work, do not enter it a second time. If not, simply go on."}</p>
        </div>
      )}
    </div>
  );
}

/** From what is in the form now: the address, what visitors get, what publishing still needs, and what a changed section means. */
export function ResourcePlace() {
  const { hasPublishedDoc } = useDocumentInfo();
  const [fields] = useAllFormFields();
  useSaveAfterRefusal();
  const value = (name: string) => fields[name]?.value;
  const text = (name: string) => (typeof value(name) === "string" ? (value(name) as string).trim() : "");

  const section = text("section");
  const slug = text("slug");
  const address = resourceAddress({ section, slug });
  const link = text("link");
  const works = Boolean(link) && resourceLink(link) === true;
  const opens = [value("pdf") && "PDF to read and download", works && `link to ${new URL(link).hostname.replace(/^www\./, "")}`].filter(Boolean);
  const missing = missingFromResource({
    licence: text("licence"),
    link: works ? link : "",
    pdf: value("pdf"),
    permissionRecord: text("permissionRecord"),
    rights: text("rights"),
    section,
    slug,
    summary: text("summary"),
    title: text("title"),
    type: text("type"),
  });
  const aside = keptAside(section, (field) => value(field));
  const before = fields.section?.initialValue;
  const moves = hasPublishedDoc && isResourceSection(before) && isResourceSection(section) && before !== section;

  return (
    <section className="escdu-uses" aria-labelledby="escdu-place">
      <h3 id="escdu-place">On the website</h3>
      <p className="escdu-address">{address ?? (isResourceSection(section) ? `${resourceSections[section].path}. Its own address is made from the title when you save` : "Choose where it belongs to see the page.")}</p>
      {moves && (
        <p>
          <strong>Moves</strong> from {resourceSections[before].label} to {resourceSections[section].label} when you publish. Its old address will lead to the new place.
        </p>
      )}
      <p>
        <strong>Visitors open:</strong> {opens.join(", and ") || "nothing yet"}
      </p>
      {missing.length > 0 && (
        <p>
          <strong>Before publishing, add:</strong> {missing.map(({ name }) => name).join(", ")}
        </p>
      )}
      {Boolean(value("pdf")) && !rightsConfirmed(value("rights")) && (
        <p>
          <strong>Cannot be saved</strong> with a PDF while its rights are not confirmed.
        </p>
      )}
      {aside.length > 0 && isResourceSection(section) && (
        <p>
          <strong>Kept, but not shown</strong> under {resourceSections[section].label}: {aside.join(", ")}. It comes back if you change the section back.
        </p>
      )}
      {Boolean(value("incomplete")) && (
        <p>
          <strong>Marked as incomplete.</strong> It cannot be published until you remove the mark below.
        </p>
      )}
    </section>
  );
}

type Texts = Record<string, Record<string, unknown> | null | undefined>;

/** Above the three introductions: that they are published together, and which of them differ from the website now. */
export function PagesTogether() {
  const { config } = useConfig();
  const { data, hasPublishedDoc } = useDocumentInfo();
  const [live, setLive] = useState<Texts | null>(null);
  const saved = (data as { updatedAt?: string } | undefined)?.updatedAt;
  useEffect(() => {
    let open = true;
    fetch(`${config.routes.api}/globals/resource-pages?depth=0&draft=false`, { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((doc) => open && setLive(doc?._status === "published" ? doc : null))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [config.routes.api, hasPublishedDoc, saved]);

  const changed = useFormFields(([fields]) =>
    live
      ? Object.entries(resourceSections)
          .filter(([key]) =>
            Object.entries(fields).some(([path, field]) => {
              const [tab, name] = path.split(".");
              return tab === key && Boolean(name) && String(idOf(field.value) ?? "") !== String(idOf(live[key]?.[name]) ?? "");
            }),
          )
          .map(([, { label }]) => label)
          .join(", ")
      : "",
  );
  return (
    <div className="escdu-notice" role="note">
      <p>
        <strong>The three pages are published together.</strong> “Publish changes” makes the texts in all three tabs public at once, so check every tab first. Save Draft changes nothing on the website.
      </p>
      <p>
        Preview the last saved draft:{" "}
        {Object.entries(resourceSections).map(([key, { label }], i) => (
          <span key={key}>
            {i > 0 && ", "}
            <a href={`${previewUrl("resource-pages")}&section=${key}`} target="_blank" rel="noopener">
              {label}
            </a>
          </span>
        ))}
        .
      </p>
      <p role="status">
        {live ? (changed ? `Different from the website now: ${changed}.` : "All three are the same as on the website.") : "None of these texts is on the website yet."}
      </p>
    </div>
  );
}
