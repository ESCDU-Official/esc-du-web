"use client";

import { useField, useFormFields, useRowLabel } from "@payloadcms/ui";
import { competitionKinds, sessionKinds } from "../../content/summits";
import { videoId } from "../../content/video";
import { dhakaDay } from "../../lib/event-times";

const cut = (text: string, length = 80) => (text.length > length ? `${text.slice(0, length).trimEnd()} …` : text);
const join = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" · ");
const dayAndMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
/** Payload draws the title of every row again after each key, and writing a date is slow. */
const shortDays = new Map<string, string>();
const shortDay = (value?: string) => {
  if (!value) return;
  const known = shortDays.get(value);
  if (known !== undefined) return known;
  const day = dhakaDay(value);
  const label = day ? dayAndMonth.format(new Date(`${day}T00:00:00Z`)) : "";
  shortDays.set(value, label);
  return label;
};

/** "12. Dr Nadia Sample, Professor, Sample University" */
export function PersonTitle() {
  const { data, rowNumber } = useRowLabel<{ copiedFrom?: string; designation?: string; institution?: string; name?: string }>();
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {cut([data?.name || "New person", data?.designation, data?.institution].filter(Boolean).join(", "), 110)}
      {data?.copiedFrom && <span className="escdu-muted"> (copied, to be confirmed)</span>}
    </span>
  );
}

/** "24 Feb · 7:30 PM · Panel discussion · Digital Promise and the Role of Governance" */
export function SessionTitle() {
  const { data } = useRowLabel<{ day?: string; kind?: keyof typeof sessionKinds; place?: string; start?: string; title?: string; video?: string }>();
  const when = join(shortDay(data?.day), data?.start, data?.kind && sessionKinds[data.kind]);
  return (
    <span>
      {when && <span className="escdu-muted">{when} · </span>}
      {cut(data?.title || "New session")}
      {data?.place && <span className="escdu-muted"> · {cut(data.place, 40)}</span>}
      {videoId(data?.video) && <span className="escdu-muted"> · video</span>}
    </span>
  );
}

export function CompetitionTitle() {
  const { data, path } = useRowLabel<{ kind?: keyof typeof competitionKinds; title?: string }>();
  const results = useFormFields(([fields]) => fields[`${path}.results`]?.rows?.length ?? 0);
  return (
    <span>
      {cut(data?.title || "New competition")}
      <span className="escdu-muted">
        {data?.kind && ` · ${competitionKinds[data.kind]}`}
        {results > 0 && ` · ${results === 1 ? "1 result" : `${results} results`}`}
      </span>
    </span>
  );
}

/** "Champion: Team Sample" */
export function ResultTitle() {
  const { data } = useRowLabel<{ award?: string; names?: string; team?: string }>();
  return <span>{cut([data?.award, data?.team || data?.names].filter(Boolean).join(": ") || "New result")}</span>;
}

export function PartnerTitle() {
  const { data } = useRowLabel<{ heading?: string; name?: string }>();
  return (
    <span>
      {cut(data?.name || "New partner")}
      {data?.heading && <span className="escdu-muted"> · {cut(data.heading, 50)}</span>}
    </span>
  );
}

export function VenueTitle() {
  const { data } = useRowLabel<{ address?: string; name?: string }>();
  return <span>{cut([data?.name, data?.address].filter(Boolean).join(", ") || "New venue")}</span>;
}

export function PressTitle() {
  const { data } = useRowLabel<{ day?: string; outlet?: string; title?: string }>();
  return <span>{cut([data?.outlet, data?.title].filter(Boolean).join(": ") || "New report", 110)}</span>;
}

export function NamedTitle() {
  const { data, rowNumber } = useRowLabel<{ title?: string }>();
  return <span>{cut(data?.title || `No title yet (${(rowNumber ?? 0) + 1})`, 110)}</span>;
}

/** Words to choose from, while the field is empty. "places" offers the venues of this Summit and the places of its other sessions. */
export function Suggestions({ words }: { words: string[] | "places" }) {
  const { disabled, path, readOnly, setValue, value } = useField<string>();
  const empty = !value?.trim();
  const places = useFormFields(([fields]) => {
    if (words !== "places" || !empty) return "";
    const read = (list: string, name: string) => (fields[list]?.rows ?? []).map((_, i) => String(fields[`${list}.${i}.${name}`]?.value ?? "").trim());
    return [...new Set([...read("venues", "name"), ...read("sessions", "place")])].filter(Boolean).slice(0, 6).join("\n");
  });
  const list = words === "places" ? places.split("\n").filter(Boolean) : words;
  if (!empty || readOnly || !list.length) return null;
  return (
    <p className="escdu-suggestions">
      {list.map((word) => (
        <button key={word} type="button" disabled={disabled} aria-describedby={`field-${path.replaceAll(".", "__")}`} onClick={() => setValue(word)}>
          {word}
        </button>
      ))}
    </p>
  );
}
