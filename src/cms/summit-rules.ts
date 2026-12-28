import { ValidationError, type CollectionBeforeChangeHook, type PayloadRequest, type Where } from "payload";
import type { Summit } from "@/payload-types";
import { lostPeople, missingFromSummit, outlineOf, personUses, SUMMIT_LIMITS } from "../content/summits";
import { assetKey, claimRecords, visibleAssets } from "./assets";
import { contactDetailsIn, studentNumbersIn } from "./public-text";
import { refusal, type Reason } from "./refusal";

const idOf = (value: unknown) => (value && typeof value === "object" && "id" in value ? value.id : value) as string | null | undefined;
const idsOf = (list: unknown[] | null | undefined) => (list ?? []).flatMap((item) => idOf(item) ?? []);

/** Whether a linked album or publication can be opened by visitors now. A private one is no reason to publish an otherwise empty Summit. */
async function hasPublicLink(req: PayloadRequest, { albums, publications }: Summit) {
  for (const [collection, ids] of [["albums", idsOf(albums)], ["publications", idsOf(publications)]] as const) {
    if (!ids.length) continue;
    const where: Where = { and: [{ id: { in: ids } }, { _status: { equals: "published" } }] };
    // Trashed ones are left out by Payload.
    if ((await req.payload.count({ collection, req, where })).totalDocs) return true;
  }
  return false;
}

/** For a title that somebody typed. Payload cuts its notice at a colon and at commas, to make a list. */
const plain = (text: string) => {
  const words = text.replace(/\s*:\s*/g, " – ").replace(/,/g, "");
  return words.length > 70 ? `${words.slice(0, 70).trimEnd()} …` : words;
};

/** "Person 12", for a message that is read far from the field itself. */
function placeOf(path: string) {
  const [list, row, inner, at] = path.split(".");
  const n = Number(row) + 1;
  if (list === "people") return `Person ${n}`;
  if (list === "partners") return `Partner ${n}`;
  if (list === "sessions") return `Session ${n}`;
  if (list === "competitions") return inner === "results" ? `Result ${Number(at) + 1} of competition ${n}` : `Competition ${n}`;
  return "Text";
}

/** Private details of people. In other texts an email address can be meant to be public, such as the one that takes essays. */
function privateDetails(summit: Summit): Reason[] {
  const reasons: Reason[] = [];
  // The record itself and the private notes are not part of the page.
  const { competitions, dateNote, introduction, recordings, notice, partners, people, press, sessions, summary, theme, venues } = summit;
  const all = { competitions, dateNote, introduction, recordings, notice, partners, people, press, sessions, summary, theme, venues };
  for (const { detail, path } of contactDetailsIn(all)) {
    const aboutPeople = /^people\.|\.(participants|judges|results)\./.test(path);
    if (detail !== "an email address" || aboutPeople) reasons.push({ path, label: placeOf(path), message: `This contains ${detail}. It would be public.` });
  }
  const named = {
    people: people?.map(({ designation, institution, name, part }) => ({ designation, institution, name, part })),
    competitions: competitions?.map(({ results }) => ({ results: results?.map(({ award, institution, names, team }) => ({ award, institution, names, team })) })),
  };
  for (const path of studentNumbersIn(named)) {
    if (!reasons.some((reason) => reason.path === path)) reasons.push({ path, label: placeOf(path), message: "This contains a number that may be a student ID. It would be public." });
  }
  return reasons;
}

/** Two rows with one identifier would make it unclear whom a session means. The editor never makes them; a request from elsewhere could. */
function sameIdentifier({ people }: Summit) {
  const ids = (people ?? []).flatMap(({ id }) => id ?? []);
  const again = ids.find((id, i) => ids.indexOf(id) !== i);
  return again && (people ?? []).findLastIndex(({ id }) => id === again);
}

/** The same person with the same role twice in one session. */
function namedTwice(summit: Summit) {
  return (["sessions", "competitions"] as const).flatMap((list) =>
    (summit[list] ?? []).flatMap((row, i) => {
      const field = "participants" in row ? "participants" : "judges";
      const rows = ("participants" in row ? row.participants : "judges" in row ? row.judges : null) ?? [];
      const keys = rows.map((one) => [one.person, "role" in one ? one.role : "", one.detail?.toLowerCase()].join("|"));
      const again = keys.findIndex((key, n) => keys.indexOf(key) !== n);
      return again < 0 ? [] : [{ path: `${list}.${i}.${field}.${again}.person`, title: row.title?.trim() || placeOf(`${list}.${i}`) }];
    }),
  );
}

/** Another published Summit that this event belongs to. Its page could not follow both. */
async function eventIsTaken(req: PayloadRequest, id: unknown, event: string) {
  // So that two Summits that are published at the same moment cannot both take it.
  await claimRecords(req, { collection: "events", where: { id: { equals: event } } }, "The related event is being saved as well. Please try again in a moment.");
  const { docs } = await req.payload.find({
    collection: "summits",
    depth: 0,
    limit: 1,
    pagination: false,
    req,
    select: { title: true },
    where: { and: [{ event: { equals: event } }, { _status: { equals: "published" } }, ...(id ? [{ id: { not_equals: id } }] : [])] },
  });
  return docs[0]?.title;
}

/**
 * What only the whole Summit can tell. Like every check it applies when a Summit
 * is published, and drafts may be unfinished. Only an unclear list of people is
 * refused in a draft as well.
 */
export const checkSummit: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  const whole = { ...originalDoc, ...data } as Summit;
  const same = sameIdentifier(whole);
  if (same) {
    const message = "Two people have the same identifier, so sessions could name the wrong one. Remove this row and add the person again.";
    throw new ValidationError({ collection: collection.slug, errors: [{ message, path: `people.${same}.name` }], req }, req.t);
  }
  const files = new Set(visibleAssets(collection.flattenedFields, whole).map(assetKey)).size;
  const outline = outlineOf(whole, files);
  if (data._status === "published") {
    const linked = !outline.content && (await hasPublicLink(req, whole));
    const reasons: Reason[] = missingFromSummit({ ...whole, outline }, linked, Date.now());
    for (const path of new Set(lostPeople(whole).map(({ path }) => path))) {
      const use = personUses(whole).find((one) => one.path === path)!;
      reasons.push({ path, label: use.title, message: "This names somebody who is no longer in the list of people. Choose the person again, or remove the name" });
    }
    for (const { path, title } of namedTwice(whole)) reasons.push({ path, label: title, message: "The same person is named twice with the same role" });
    whole.people?.forEach(({ copiedFrom, name }, i) => {
      if (copiedFrom) reasons.push({ path: `people.${i}.name`, label: name || `Person ${i + 1}`, message: `Copied from the ${copiedFrom}. Confirm that the details are right for this Summit` });
    });
    if (files > SUMMIT_LIMITS.files) {
      reasons.push({ path: "photographs", label: "Photographs and PDFs", message: `This Summit uses ${files} files, and ${SUMMIT_LIMITS.files} is the most. Move photographs to a photo album` });
    }
    const event = idOf(whole.event);
    if (whole.registration?.source === "event" && !event) reasons.push({ path: "event", label: "Related event", message: "Choose the event that takes the registrations" });
    if (event) {
      const other = await eventIsTaken(req, operation === "update" ? originalDoc.id : undefined, event);
      if (other) reasons.push({ path: "event", label: "Related event", message: `This event already belongs to the ${other}` });
    }
    reasons.push(...privateDetails(whole));
    if (reasons.length) throw refusal(collection.slug, reasons.map((reason) => ({ ...reason, label: plain(reason.label) })), req);
  }
  return { ...data, outline };
};
