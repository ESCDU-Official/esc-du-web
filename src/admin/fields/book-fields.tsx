"use client";

import { useAllFormFields, useFormFields, useRowLabel } from "@payloadcms/ui";
import { bookAddress, contributorRoles, disciplines, disciplinesOf, missingFromBook, placeKinds, PRICE_DAYS, priceEnds, priceLabel, priceShows, type ContributorRole, type PlaceKind } from "../../content/books";
import { dayLabel, dhakaDay } from "../../lib/event-times";
import { useSaveAfterRefusal } from "./use-refused";

/** "2. Esther Duflo, editor" */
export function PersonTitle() {
  const { data, rowNumber } = useRowLabel<{ name?: string; role?: ContributorRole }>();
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {[data?.name || "New person", data?.role && contributorRoles[data.role]?.toLowerCase()].filter(Boolean).join(", ")}
    </span>
  );
}

/** "1. Nilkhet, bookshop" */
export function PlaceTitle() {
  const { data, rowNumber } = useRowLabel<{ kind?: PlaceKind; link?: string; name?: string }>();
  return (
    <span>
      {(rowNumber ?? 0) + 1}. {[data?.name || "New place", data?.kind && placeKinds[data.kind]?.label.split(",")[0].toLowerCase(), data?.link && "with a link"].filter(Boolean).join(", ")}
    </span>
  );
}

const day = (time: number) => dayLabel(dhakaDay(time)!);

/** Under the price: whether visitors see it, and until when. */
export function PriceState() {
  const [from, to, checked] = useFormFields(([fields]) => ["priceFrom", "priceTo", "priceChecked"].map((name) => fields[name]?.value)) as [number?, number?, string?];
  const label = priceLabel(from, to);
  const ends = priceEnds(checked);
  return (
    <p className="escdu-count" role="status">
      {!label
        ? "No price is shown. An old price of which nobody knows the date belongs in the private notes."
        : !ends
          ? "Enter the day on which the price was checked."
          : priceShows(checked)
            ? `Visitors see ${label} until ${day(ends - 1)}, if this is published.`
            : `Visitors no longer see this price: it was checked more than ${PRICE_DAYS} days ago. It stays here. Check it again and enter the new day to show it.`}
    </p>
  );
}

/** From what is in the form now: the address, the pages it appears on, and what publishing still needs. */
export function BookPlace() {
  const [fields] = useAllFormFields();
  useSaveAfterRefusal();
  const value = (name: string) => fields[name]?.value;
  const text = (name: string) => (typeof value(name) === "string" ? (value(name) as string).trim() : "");
  const rows = (list: string) => (fields[list]?.rows ?? []).map((_, i) => ({ name: text(`${list}.${i}.name`), role: text(`${list}.${i}.role`) }));
  const price = (name: string) => (typeof value(name) === "number" ? (value(name) as number) : null);

  const slug = text("slug");
  const shelves = disciplinesOf({ discipline: value("discipline"), otherDisciplines: value("otherDisciplines") });
  const missing = missingFromBook({
    authors: rows("authors"),
    contributors: rows("contributors"),
    discipline: text("discipline"),
    priceChecked: text("priceChecked"),
    priceFrom: price("priceFrom"),
    priceTo: price("priceTo"),
    slug,
    synopsis: text("synopsis"),
    title: text("title"),
  });
  return (
    <section className="escdu-uses" aria-labelledby="escdu-place">
      <h3 id="escdu-place">On the website</h3>
      <p className="escdu-address">{bookAddress(slug) ?? "Its address is made from the title when you save"}</p>
      {shelves.length > 0 && (
        <p>
          <strong>Appears under:</strong> {shelves.map((key) => disciplines[key]).join(", ")}
        </p>
      )}
      {missing.length > 0 && (
        <p>
          <strong>Before publishing, add:</strong> {missing.map(({ name }) => name).join(", ")}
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
