"use client";

import { Button, FieldError, ReactSelect, toast, useConfig, useDocumentInfo, useField, useForm, useFormFields, useFormProcessing } from "@payloadcms/ui";
import type { FormState } from "payload";
import { useEffect, useMemo, useRef, useState } from "react";
import { personUses, sessionRoles, SUMMIT_LIMITS, type Participant } from "../../content/summits";
import { useOpenRow } from "./open-row";

/*
 * Everything here names people by the identifier of their row in the People tab.
 * It stays the same when rows are moved or a name is corrected, and a new row
 * always gets a new one.
 */

type Use = { place: string; path: string; person: string; role?: string };
type Reading = { roster: string; uses: Use[] };

const text = (fields: FormState, path: string) => String(fields[path]?.value ?? "").trim();

/** Many parts of the page ask for the same thing after every change of the form. It is worked out once for each state of it. */
const readings = new WeakMap<FormState, Reading>();
function readingOf(fields: FormState): Reading {
  const known = readings.get(fields);
  if (known) return known;
  const people = (fields.people?.rows ?? []).map(({ id }, i) => [id, text(fields, `people.${i}.name`), text(fields, `people.${i}.institution`)]);
  const chosen = (list: string, row: number, field: string): Participant[] =>
    (fields[`${list}.${row}.${field}`]?.rows ?? []).map((_, i) => ({
      person: text(fields, `${list}.${row}.${field}.${i}.person`),
      role: text(fields, `${list}.${row}.${field}.${i}.role`),
    }));
  const rowsOf = (list: string) => (fields[list]?.rows ?? []).map((_, row) => ({ row, title: text(fields, `${list}.${row}.title`) }));
  const uses = personUses({
    sessions: rowsOf("sessions").map(({ row, title }) => ({ title, participants: chosen("sessions", row, "participants") })),
    competitions: rowsOf("competitions").map(({ row, title }) => ({ title, judges: chosen("competitions", row, "judges") })),
  }).map(({ path, person, role, title }) => ({ path, person, place: title, role }));
  const reading = { roster: JSON.stringify(people), uses };
  readings.set(fields, reading);
  return reading;
}
type Roster = [id: string, name: string, institution: string][];
const useRoster = () => {
  const roster = useFormFields(([fields]) => readingOf(fields).roster);
  return useMemo(() => JSON.parse(roster) as Roster, [roster]);
};
/** The uses that `keep` lets through, as text, so that nothing is drawn again while they stay the same. */
const useUses = (keep: (use: Use, fields: FormState) => boolean) => {
  const uses = useFormFields(([fields]) => JSON.stringify(readingOf(fields).uses.filter((use) => keep(use, fields))));
  return useMemo(() => JSON.parse(uses) as Use[], [uses]);
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "A, B and 3 more" */
const some = (list: string[]) => {
  const names = [...new Set(list)];
  return names.length > 4 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : names.join(", ");
};

/** Without this the list also searches the identifiers, which nobody sees, and "60" or "Abed" could offer somebody else first. */
const onlyByLabel = ({ label }: { label: string }, typed: string) => typed.toLowerCase().split(/\s+/).every((word) => label.toLowerCase().includes(word));

type ChosenProps = { description: string; label: string; path: string; readOnly?: boolean; withRoles: boolean };

/** The people of a session or the judges of a competition. */
export function ChosenPeople(props: ChosenProps) {
  return useOpenRow(props.path) ? <Chooser {...props} /> : null;
}

function Chooser({ description, label, path, readOnly, withRoles }: ChosenProps) {
  const { dispatchFields, moveFieldRow, removeFieldRow, setModified } = useForm();
  const { rows = [] } = useField<number>({ path, hasRows: true });
  // Like Payload's own lists: nothing changes until a save is complete, or the answer would bring it back.
  const saving = useFormProcessing();
  const roster = useRoster();
  const people = useMemo(() => new Map(roster.map(([id, name]) => [id, name || "Unnamed person"])), [roster]);
  const chosen = useFormFields(([fields]) => rows.map((_, i) => text(fields, `${path}.${i}.person`)).join(","));
  const options = useMemo(() => {
    const here = new Set(chosen.split(","));
    return roster
      .filter(([, name]) => name)
      .map(([id, name, institution]) => ({ value: id, label: `${name}${institution ? `, ${institution}` : ""}${here.has(id) ? " (already here)" : ""}` }));
  }, [chosen, roster]);

  const plain = (value: string) => ({ initialValue: value, passesCondition: true, valid: true, value });
  const add = (person: string) => {
    dispatchFields({
      type: "ADD_ROW",
      path,
      rowIndex: rows.length,
      subFieldState: { person: plain(person), ...(withRoles && { role: plain("speaker") }), detail: plain("") },
    });
    setModified(true);
  };

  return (
    <div className="field-type escdu-chosen">
      <p className="field-label">{label}</p>
      {rows.length > 0 && (
        <ol>
          {rows.map((row, i) => (
            <ChosenPerson
              key={row.id}
              first={i === 0}
              last={i === rows.length - 1}
              names={people}
              path={`${path}.${i}`}
              readOnly={readOnly}
              saving={saving}
              withRoles={withRoles}
              onMove={(by) => moveFieldRow({ path, moveFromIndex: i, moveToIndex: i + by })}
              onRemove={() => removeFieldRow({ path, rowIndex: i })}
            />
          ))}
        </ol>
      )}
      {!readOnly &&
        (options.length ? (
          <ReactSelect
            // Empty again after each choice.
            key={rows.length}
            inputId={`add-${path}`}
            filterOption={onlyByLabel}
            disabled={saving}
            isClearable={false}
            isSearchable
            options={options}
            placeholder="Type a name to add somebody"
            onChange={(choice) => {
              const one = Array.isArray(choice) ? choice[0] : choice;
              if (one?.value) add(String(one.value));
            }}
          />
        ) : (
          <p>Nobody is in the People tab yet. Enter people there first.</p>
        ))}
      <p className="field-description">{description}</p>
    </div>
  );
}

function ChosenPerson(props: { first: boolean; last: boolean; names: Map<string, string>; onMove: (by: number) => void; onRemove: () => void; path: string; readOnly?: boolean; saving: boolean; withRoles: boolean }) {
  const { first, last, names, onMove, onRemove, path, readOnly, saving, withRoles } = props;
  const { errorMessage, showError, value: person } = useField<string>({ path: `${path}.person` });
  const { setValue: setRole, value: role } = useField<string>({ path: `${path}.role` });
  const { setValue: setDetail, value: detail } = useField<string>({ path: `${path}.detail` });
  const name = names.get(person);
  const who = name ?? "this person";
  return (
    <li data-lost={!name || undefined}>
      <div className="escdu-chosen__name">
        <FieldError path={`${path}.person`} message={errorMessage} showError={showError} />
        {name ?? <strong>Somebody who is no longer in the People tab</strong>}
      </div>
      {withRoles && (
        <select aria-label={`Role of ${who}`} value={role ?? "speaker"} disabled={readOnly || saving} onChange={(event) => setRole(event.target.value)}>
          {Object.entries(sessionRoles).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      )}
      <input
        type="text"
        aria-label={`Note about ${who}`}
        placeholder={role === "other" ? "Which role?" : "Note, optional"}
        maxLength={120}
        value={detail ?? ""}
        disabled={readOnly || saving}
        onChange={(event) => setDetail(event.target.value)}
      />
      {!readOnly && (
        <span className="escdu-chosen__actions">
          <button type="button" disabled={first || saving} aria-label={`Move ${who} up`} onClick={() => onMove(-1)}>
            ↑
          </button>
          <button type="button" disabled={last || saving} aria-label={`Move ${who} down`} onClick={() => onMove(1)}>
            ↓
          </button>
          <button type="button" disabled={saving} aria-label={`Remove ${who} from here`} onClick={onRemove}>
            Remove
          </button>
        </span>
      )}
    </li>
  );
}

/** At the top of a person: where they are named, whether another name was typed over theirs, and whether a copy was checked. */
export function PersonUses({ path }: { path: string }) {
  const row = path.slice(0, path.lastIndexOf("."));
  const id = useFormFields(([fields]) => text(fields, `${row}.id`));
  const name = useFormFields(([fields]) => text(fields, `${row}.name`));
  const saved = useFormFields(([fields]) => String(fields[`${row}.name`]?.initialValue ?? "").trim());
  const { setValue: setCopied, value: copiedFrom } = useField<string | null>({ path: `${row}.copiedFrom` });
  const uses = useUses((use) => use.person === id);
  const renamed = Boolean(uses.length && saved && name && saved !== name);
  if (!uses.length && !copiedFrom) return null;
  return (
    <div className="escdu-person">
      {copiedFrom && (
        <div className="escdu-notice">
          <p>
            <strong>Copied from the {copiedFrom}.</strong> Are the designation, institution, biography and portrait right for this Summit? Changes here never affect the earlier one.
          </p>
          <Button buttonStyle="secondary" size="small" margin={false} onClick={() => setCopied(null)}>
            The details are right
          </Button>
        </div>
      )}
      {uses.length > 0 && (
        <p>
          <strong>Named in:</strong> {uses.map(({ place, role }) => `${place}${role ? ` (${role})` : ""}`).join("; ")}
        </p>
      )}
      {renamed && (
        <div className="escdu-notice" role="status">
          <p>
            <strong>The saved name is “{saved}”.</strong> {count(uses.length, "place", "places")} will now show “{name}”. That is right for a correction. For another person, bring the old name back and add a new entry.
          </p>
        </div>
      )}
    </div>
  );
}

/** Above the lists of people and sessions: names that lead nowhere, and copies that nobody has checked. */
export function PeopleNotice({ copies = false }: { copies?: boolean }) {
  const { dispatchFields, getFields, setModified } = useForm();
  const saving = useFormProcessing();
  const roster = useRoster();
  const lost = useUses((use, fields) => !(fields.people?.rows ?? []).some(({ id }) => id === use.person));
  const unchecked = useFormFields(([fields]) => (copies ? (fields.people?.rows ?? []).filter((_, i) => fields[`people.${i}.copiedFrom`]?.value).length : 0));
  const before = useRef({ lost: lost.length, roster });

  // Removing somebody can happen far below this notice, so it is said at once.
  useEffect(() => {
    const last = before.current;
    before.current = { lost: lost.length, roster };
    if (lost.length <= last.lost || last.roster.length <= roster.length) return;
    const gone = last.roster.filter(([id]) => !roster.some(([other]) => other === id) && lost.some(({ person }) => person === id)).map(([, name]) => name || "The person");
    if (gone.length) toast.warning(`${some(gone)} was removed, but is still named in ${some(lost.map(({ place }) => place)).replace(/:/g, " –")}. Choose somebody else there before publishing.`, { duration: 12_000 });
  }, [lost, roster]);

  /** From the end, so that the places of the others stay right. */
  const takeOut = () => {
    for (const { path } of [...lost].reverse()) {
      const [, list, row] = path.match(/^(.*)\.(\d+)\.person$/)!;
      dispatchFields({ type: "REMOVE_ROW", path: list, rowIndex: Number(row) });
    }
    setModified(true);
  };
  const confirmAll = () => {
    const fields = getFields();
    (fields.people?.rows ?? []).forEach((_, i) => {
      if (fields[`people.${i}.copiedFrom`]?.value) dispatchFields({ type: "UPDATE", path: `people.${i}.copiedFrom`, value: null });
    });
    setModified(true);
  };

  if (!lost.length && !unchecked) return null;
  return (
    <div className="field-type">
      {lost.length > 0 && (
        <div className="escdu-notice" role="status">
          <p>
            <strong>{count(lost.length, "place names", "places name")} somebody who is no longer in the People tab:</strong> {some(lost.map(({ place }) => place))}. Choose the right person there, or take the empty names out. Nothing is chosen for you.
          </p>
          <Button buttonStyle="secondary" size="small" margin={false} disabled={saving} onClick={takeOut}>
            Take the empty names out
          </Button>
        </div>
      )}
      {unchecked > 0 && (
        <div className="escdu-notice">
          <p>
            <strong>{count(unchecked, "copied person", "copied people")} to be confirmed.</strong> Designations and institutions change between Summits. Open each one and check it, or confirm all of them once you have.
          </p>
          <Button buttonStyle="secondary" size="small" margin={false} disabled={saving} onClick={confirmAll}>
            All of them are right
          </Button>
        </div>
      )}
    </div>
  );
}

type Person = { biography?: string; designation?: string; frameX?: number; frameY?: number; id: string; institution?: string; name?: string; photo?: string; profile?: string };
type Earlier = { id: string; outline?: { people?: number }; title?: string; year?: number };
const COPIED = ["name", "designation", "institution", "biography", "profile", "photo", "frameX", "frameY"] as const;
/** An identifier like the ones that Payload gives to new rows. */
const newRowId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, "0")).join("");
const keyOf = (name: string | undefined) => (name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

/** Copies people of another Summit. The copies are entries of their own: nothing connects them to the others, and only the portrait is the same file. */
export function CopyPeople() {
  const { config } = useConfig();
  const { id } = useDocumentInfo();
  const { dispatchFields, getFields, setModified } = useForm();
  const saving = useFormProcessing();
  const roster = useRoster();
  const [summits, setSummits] = useState<Earlier[]>();
  const [from, setFrom] = useState<Earlier & { people: Person[] }>();
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState("");
  const here = useMemo(() => new Set(roster.map(([, name]) => keyOf(name)).filter(Boolean)), [roster]);
  const room = SUMMIT_LIMITS.people - roster.length;

  const read = async <T,>(path: string): Promise<T | undefined> => {
    setNote("");
    const response = await fetch(`${config.routes.api}/summits${path}`, { credentials: "include" }).catch(() => null);
    if (response?.ok) return response.json();
    setNote("The other Summits could not be read. Please try again.");
  };
  const showSummits = async () => {
    const own = id ? `&where[id][not_equals]=${id}` : "";
    const answer = await read<{ docs: Earlier[] }>(`?depth=0&draft=true&limit=50&sort=-year&select[title]=true&select[year]=true${own}`);
    if (answer) setSummits(answer.docs.filter(({ outline }) => outline?.people));
  };
  const showPeople = async (summit: Earlier) => {
    const answer = await read<{ people?: Person[] }>(`/${summit.id}?depth=0&draft=true&select[people]=true`);
    if (!answer) return;
    setPicked(new Set());
    setFrom({ ...summit, people: answer.people ?? [] });
  };
  const free = (from?.people ?? []).filter(({ name }) => name && !here.has(keyOf(name)));

  const copy = () => {
    const chosen = free.filter((person) => picked.has(person.id)).slice(0, room);
    const plain = (value: unknown) => ({ initialValue: value, passesCondition: true, valid: true, value });
    const added = chosen.map(() => ({ collapsed: true, id: newRowId(), isLoading: true }));
    const before = getFields().people?.rows ?? [];
    chosen.forEach((person, i) =>
      dispatchFields({
        type: "ADD_ROW",
        path: "people",
        rowIndex: roster.length + i,
        subFieldState: { id: plain(added[i].id), ...Object.fromEntries(COPIED.map((name) => [name, plain(person[name] ?? null)])), copiedFrom: plain(from!.title ?? "earlier Summit") },
      }),
    );
    // Payload opens new rows, which would be a very long page here.
    dispatchFields({ type: "SET_ROW_COLLAPSED", path: "people", updatedRows: [...before, ...added] });
    if (chosen.length) setModified(true);
    setPicked(new Set());
    setNote(`${count(chosen.length, "person was", "people were")} added at the end of the list. Check their details below.`);
  };

  return (
    <section className="field-type escdu-uses" aria-labelledby="escdu-copy">
      <h3 id="escdu-copy">Copy people from another Summit</h3>
      <p>Each copy becomes an entry of its own. You confirm its details before publishing, and changes never affect the other Summit.</p>
      {!summits ? (
        <Button buttonStyle="secondary" size="small" onClick={() => void showSummits()}>
          Choose a Summit
        </Button>
      ) : !summits.length ? (
        <p>No other Summit has people yet.</p>
      ) : (
        <p className="escdu-suggestions">
          {summits.map((summit) => (
            <button key={summit.id} type="button" aria-pressed={from?.id === summit.id} onClick={() => void showPeople(summit)}>
              {summit.title}
              {summit.year ? `, ${summit.year}` : ""} ({summit.outline?.people})
            </button>
          ))}
        </p>
      )}
      {from && (
        <>
          <fieldset className="escdu-copy">
            <legend>People of the {from.title}</legend>
            {from.people.map((person) => {
              const present = here.has(keyOf(person.name));
              return (
                <label key={person.id} data-off={present || !person.name || undefined}>
                  <input
                    type="checkbox"
                    checked={!present && picked.has(person.id)}
                    disabled={present || !person.name}
                    onChange={() =>
                      setPicked((old) => {
                        const next = new Set(old);
                        if (!next.delete(person.id)) next.add(person.id);
                        return next;
                      })
                    }
                  />
                  <span>
                    {[person.name || "Unnamed person", person.institution].filter(Boolean).join(", ")}
                    {present && " (already here)"}
                  </span>
                </label>
              );
            })}
          </fieldset>
          <p className="escdu-copy__actions">
            <Button buttonStyle="secondary" size="small" margin={false} disabled={!free.length} onClick={() => setPicked(new Set(free.map((person) => person.id)))}>
              Choose all
            </Button>
            <Button buttonStyle="secondary" size="small" margin={false} disabled={saving || !picked.size || room < 1} onClick={copy}>
              {picked.size ? `Copy ${count(Math.min(picked.size, room), "person", "people")}` : "Copy"}
            </Button>
          </p>
          {picked.size > room && <p>Only {room} more fit. A Summit holds up to {SUMMIT_LIMITS.people} people.</p>}
        </>
      )}
      <p role="status">{note}</p>
    </section>
  );
}
