"use client";

import { useField, useForm } from "@payloadcms/ui";
import type { FormState } from "payload";
import { useId, useState } from "react";
import { sessionKinds } from "../../content/summits";
import { dayLabel, dhakaDay, parseTime } from "../../lib/event-times";

type Found = { row: number; title: string; note: string; words: string; order: string };

const FEW = 6;
const MOST = 12;

/** What can be found, read from the form at the moment somebody searches. */
function entriesOf(fields: FormState, list: "people" | "sessions"): Found[] {
  const text = (path: string) => String(fields[path]?.value ?? "").trim();
  const names = new Map((fields.people?.rows ?? []).map(({ id }, i) => [id, text(`people.${i}.name`)]));
  return (fields[list]?.rows ?? []).map((_, row) => {
    const read = (name: string) => text(`${list}.${row}.${name}`);
    if (list === "people") {
      const note = [read("designation"), read("institution"), read("part")].filter(Boolean).join(", ");
      return { row, title: read("name") || "New person", note, words: `${read("name")} ${note}`, order: String(row).padStart(4, "0") };
    }
    const day = dhakaDay(read("day"));
    const people = (fields[`sessions.${row}.participants`]?.rows ?? []).map((_, i) => names.get(text(`sessions.${row}.participants.${i}.person`)) ?? "");
    const note = [day && dayLabel(day), read("start"), sessionKinds[read("kind") as keyof typeof sessionKinds], read("place")].filter(Boolean).join(" · ");
    const time = String(parseTime(read("start")) ?? 9999).padStart(4, "0");
    return { row, title: read("title") || "New session", note, words: `${read("title")} ${note} ${people.join(" ")}`, order: `${day ?? "9999"} ${time} ${String(row).padStart(4, "0")}` };
  });
}

/** Goes to one row of a long list, and opens it. */
export function RowFinder({ list }: { list: "people" | "sessions" }) {
  const id = useId();
  const { getFields } = useForm();
  const { rows = [] } = useField<number>({ path: list, hasRows: true });
  const [query, setQuery] = useState("");
  if (rows.length < FEW) return null;

  const wanted = query.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text: string) => wanted.every((word) => text.toLowerCase().includes(word));
  // What is named like this first, then where it is only mentioned.
  const found = wanted.length
    ? entriesOf(getFields(), list)
        .filter(({ words }) => has(words))
        .sort((a, b) => Number(has(b.title)) - Number(has(a.title)) || a.order.localeCompare(b.order))
    : [];

  const open = (row: number) => {
    setQuery("");
    const element = document.getElementById(`${list}-row-${row}`);
    element?.querySelector<HTMLElement>(".collapsible__toggle--collapsed")?.click();
    element?.scrollIntoView({ block: "center" });
    // The fields of a closed row are only drawn once it is open.
    setTimeout(() => element?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true }), 300);
  };

  return (
    <div className="field-type escdu-finder" role="search">
      <label className="field-label" htmlFor={id}>
        {list === "people" ? "Find a person" : "Find a session"}
      </label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        value={query}
        placeholder={list === "people" ? "Name, designation or institution" : "Title, day, place or person"}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (found[0]) open(found[0].row);
        }}
      />
      <p role="status" className="escdu-count">
        {!wanted.length ? "" : !found.length ? "Nothing found." : found.length > MOST ? `${found.length} found, the first ${MOST} are shown.` : `${found.length} found.`}
      </p>
      {found.length > 0 && (
        <ul>
          {found.slice(0, MOST).map(({ note, row, title }) => (
            <li key={row}>
              <button type="button" onClick={() => open(row)}>
                {title}
                {note && <span className="escdu-muted"> · {note}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
