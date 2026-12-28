"use client";

import { useAllFormFields, useConfig, useDocumentInfo, useFormFields } from "@payloadcms/ui";
import type { FormState } from "payload";
import { reduceFieldsToValues } from "payload/shared";
import { useEffect, useMemo, useState } from "react";
import {
  dateWarnings,
  eventWarnings,
  hasOwnContent,
  isIntroduced,
  lostPeople,
  missingFromSummit,
  phaseOf,
  summitAddress,
  summitDateLabel,
  SUMMIT_LIMITS,
  type RegistrationEvent,
  type SummitRecord,
} from "../../content/summits";
import { useSaveAfterRefusal } from "./use-refused";

type Data = Record<string, unknown>;
type Values = SummitRecord & { albums?: unknown; event?: unknown; publications?: unknown; venues?: { name?: string }[] };
type Linked = { id: string; title?: string; _status?: string };
type LinkedEvent = Linked & RegistrationEvent & { venue?: string };

/** What saving takes at the most, for all text of an entry together. See cms/form-limits.ts. */
const MOST = 1024 * 1024;
/** Long enough for nobody to notice it while typing in a large Summit. */
const REST = 500;

const phases = { upcoming: "Upcoming", ongoing: "Taking place now", past: "Past", postponed: "Postponed", cancelled: "Cancelled" } as const;
const idsIn = (value: unknown) => (Array.isArray(value) ? value : [value]).flatMap((item) => (item ? [String((item as Data).id ?? item)] : []));

/** The entry as it would be saved. In a form, an empty list is the number 0. */
const valuesOf = (fields: FormState) =>
  reduceFieldsToValues(Object.fromEntries(Object.entries(fields).map(([path, field]) => [path, field.rows?.length === 0 ? { ...field, value: [] } : field])), true) as Values;

/** Every photograph and PDF in the form, each counted once, as cms/assets.ts does for the saved entry. */
function filesIn(values: Data) {
  const files = new Set<string>();
  const IMAGES = new Set(["cover", "image", "logo", "photo", "photographs", "poster"]);
  const walk = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(walk);
    if (!value || typeof value !== "object") return;
    const data = value as Data;
    if (data.type === "upload" && data.relationTo) for (const id of idsIn(data.value)) files.add(`${data.relationTo}:${id}`);
    for (const [name, inner] of Object.entries(data)) {
      if (IMAGES.has(name)) for (const id of idsIn(inner)) files.add(`media:${id}`);
      else if (name === "documents") for (const id of idsIn(inner)) files.add(`documents:${id}`);
      else walk(inner);
    }
  };
  walk(values);
  return files.size;
}

/** What visitors would get of linked content now, so its public version. Read again when somebody returns from another tab. */
function usePublic<T extends Linked>(collection: "albums" | "events" | "publications", ids: string[], select: string[]) {
  const { config } = useConfig();
  const [found, setFound] = useState<{ docs: T[]; key: string }>();
  const key = ids.join(",");
  const query = select.map((name) => `&select[${name}]=true`).join("");
  useEffect(() => {
    if (!key) return;
    const stop = new AbortController();
    const read = async () => {
      try {
        const response = await fetch(`${config.routes.api}/${collection}?depth=0&pagination=false&where[id][in]=${key}${query}`, { credentials: "include", signal: stop.signal });
        if (response.ok) setFound({ docs: (await response.json()).docs, key });
      } catch {
        // Nothing is said about it then. Publishing checks it again.
      }
    };
    void read();
    window.addEventListener("focus", read);
    return () => {
      stop.abort();
      window.removeEventListener("focus", read);
    };
  }, [collection, config.routes.api, key, query]);
  return !key ? [] : found?.key === key ? found.docs : undefined;
}

/** The form a moment after the last change, and that moment. Reading a large Summit on every letter would slow down typing. */
function useRested(): { fields: FormState; now: number } {
  const [fields] = useAllFormFields();
  const [rested, setRested] = useState({ fields, now: 0 });
  useEffect(() => {
    const later = setTimeout(() => setRested({ fields, now: Date.now() }), REST);
    return () => clearTimeout(later);
  }, [fields]);
  return rested;
}

const isPublic = ({ _status }: Linked) => _status === "published";

/** From what is in the form now: the address, where the Summit stands, what publishing still needs, and what looks wrong. */
export function SummitPlace() {
  const { hasPublishedDoc } = useDocumentInfo();
  const { fields, now } = useRested();
  useSaveAfterRefusal();

  const { bytes, files, values } = useMemo(() => {
    const values = valuesOf(fields);
    return { bytes: new TextEncoder().encode(JSON.stringify(values)).length, files: filesIn(values as Data), values };
  }, [fields]);
  const [event] = usePublic<LinkedEvent>("events", idsIn(values.event), ["title", "startDate", "endDate", "startTime", "endTime", "timeToBeAnnounced", "venue", "registration", "_status"]) ?? [];
  const albums = usePublic("albums", idsIn(values.albums), ["_status"]);
  const publications = usePublic("publications", idsIn(values.publications), ["_status"]);

  const address = summitAddress(values);
  const saved = fields.slug?.initialValue;
  const moves = hasPublishedDoc && address && typeof saved === "string" && /^\d/.test(saved) && saved !== address;
  const outline = { content: hasOwnContent(values), introduced: isIntroduced(values) };
  const linked = [...(albums ?? []), ...(publications ?? [])].some(isPublic);
  const missing = now && albums && publications ? missingFromSummit({ ...values, outline }, linked, now) : [];
  const lost = lostPeople(values).length;
  const copied = (values.people ?? []).filter(({ copiedFrom }) => copiedFrom).length;
  const needed = [
    ...missing.map(({ label, message }) => ({ label, message })),
    ...(lost ? [{ label: "People", message: `${lost === 1 ? "One place names" : `${lost} places name`} somebody who is no longer in the People tab` }] : []),
    ...(copied ? [{ label: "People", message: `Confirm the details of ${copied === 1 ? "one copied person" : `${copied} copied people`}` }] : []),
    ...(files > SUMMIT_LIMITS.files ? [{ label: "Files", message: `Take out ${files - SUMMIT_LIMITS.files}. Photographs fit better in a photo album` }] : []),
  ];
  const warnings = now ? [...dateWarnings(values, now), ...(event ? eventWarnings(values, { ...event, published: isPublic(event) }) : [])] : [];
  const dates = now ? summitDateLabel(values, now) : undefined;
  const share = Math.round((bytes / MOST) * 100);

  return (
    <section className="escdu-uses" aria-labelledby="escdu-place">
      <h3 id="escdu-place">On the website</h3>
      <p className="escdu-address">{address ? `/summits/${address}` : "Enter the year to see the page address."}</p>
      {moves && <p>The address follows the corrected year. The old one, /summits/{saved}, will lead here.</p>}
      {now > 0 && address && (
        <p>
          <strong>{phases[phaseOf(values, now)]}</strong>
          {dates && ` · ${dates}`}
        </p>
      )}
      {needed.length > 0 && (
        <>
          <p>
            <strong>Before publishing</strong>
          </p>
          <ul data-needed>
            {needed.map(({ label, message }) => (
              <li key={label + message}>
                <span>
                  <strong>{label}.</strong> {message}.
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {warnings.length > 0 && (
        <>
          <p>
            <strong>Please check</strong>
          </p>
          <ul data-warnings>
            {warnings.map((warning) => (
              <li key={warning}>
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p>
        <strong>Files:</strong> {files} of {SUMMIT_LIMITS.files}
      </p>
      {share >= 50 && (
        <p role="status">
          <strong>Size:</strong> {share >= 100 ? "This Summit is too large to be saved. Shorten its texts first." : `${share}% of what one Summit can hold. Only texts count, not photographs or PDFs.`}
        </p>
      )}
    </section>
  );
}

/** Above the linked albums and publications: which of them visitors do not see. */
export function LinkedContent() {
  const chosen = useFormFields(([fields]) => JSON.stringify([idsIn(fields.albums?.value), idsIn(fields.publications?.value)]));
  const [albumIds, publicationIds] = useMemo(() => JSON.parse(chosen) as [string[], string[]], [chosen]);
  const albums = usePublic("albums", albumIds, ["title", "_status"]);
  const publications = usePublic("publications", publicationIds, ["title", "_status"]);
  if (!albums || !publications) return null;
  const found = [...albums, ...publications];
  const hidden = found.filter((doc) => !isPublic(doc)).map(({ title }) => title || "An unfinished draft");
  const gone = albumIds.length + publicationIds.length - found.length;
  if (!hidden.length && !gone) return null;
  return (
    <div className="field-type escdu-notice" role="status">
      {hidden.length > 0 && (
        <p>
          <strong>Not shown to visitors yet:</strong> {hidden.join(", ")}. {hidden.length === 1 ? "It appears" : "They appear"} here once published.
        </p>
      )}
      {gone > 0 && <p>{gone === 1 ? "One linked item is" : `${gone} linked items are`} in the trash or deleted, and not shown.</p>}
    </div>
  );
}
