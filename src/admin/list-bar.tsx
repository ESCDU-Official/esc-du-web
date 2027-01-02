"use client";

import { useListDrawerContext, useListQuery, useTableColumns } from "@payloadcms/ui";
import { usePathname } from "next/navigation";
import type { Column, Where } from "payload";
import { useId } from "react";

/** What a list holds, for "7 articles", and what its search field says. Payload's own text names every field that is searched, and stays the name for screen readers. */
const lists: Record<string, { one: string; many: string; hint: string }> = {
  albums: { one: "photo album", many: "photo albums", hint: "Search by title or summary" },
  announcements: { one: "announcement", many: "announcements", hint: "Search by title or summary" },
  blog: { one: "article", many: "articles", hint: "Search by title or author" },
  books: { one: "book", many: "books", hint: "Search by title, author or ISBN" },
  committees: { one: "committee", many: "committees", hint: "Search by year or member" },
  documents: { one: "PDF", many: "PDFs", hint: "Search by title or file name" },
  events: { one: "event", many: "events", hint: "Search by title or venue" },
  media: { one: "image", many: "images", hint: "Search by name or description" },
  "monthly-digest": { one: "edition", many: "editions", hint: "Search by month or article" },
  publications: { one: "publication", many: "publications", hint: "Search by title or author" },
  resources: { one: "resource", many: "resources", hint: "Search by title or author" },
  summits: { one: "Summit", many: "Summits", hint: "Search by theme or person" },
};

/** What the two directions of a column mean. */
const directions: Record<string, [string, string]> = {
  checkbox: ["no first", "yes first"],
  date: ["oldest first", "newest first"],
  number: ["lowest first", "highest first"],
};

const labelOf = ({ accessor, field }: Column) => (field && "label" in field && typeof field.label === "string" ? field.label : accessor);
/** Lists, groups and fields that are only shown have no order, and neither has what is worked out from other fields. */
const canSort = ({ field }: Column) => Boolean(field) && !["array", "blocks", "group", "ui", "richText"].includes(field.type) && !("virtual" in field && field.virtual);

/** Written as Payload's own filter panel writes it, so that the panel shows what was chosen here. */
const only = (field: string, value: unknown): Where => ({ or: [{ and: [{ [field]: { equals: value } }] }] });

/** In an address every value is text. */
const plain = (where: unknown) => JSON.stringify(where ?? null).replaceAll('"true"', "true");

const hasFilter = (where: unknown): boolean =>
  Boolean(where) && typeof where === "object" && Object.entries(where as object).some(([key, value]) => (key === "and" || key === "or" ? (value as unknown[]).some(hasFilter) : true));

/**
 * Above the table of every list: the usual filters with one click, how many
 * entries are shown, and one button that removes the search and every filter.
 * Where the table has become cards, also their order, which is otherwise
 * chosen in the heads of the columns.
 */
export function ListBar({ incomplete }: { incomplete?: boolean }) {
  const { collectionSlug, data, handleSortChange, query, refineListData } = useListQuery();
  const { columns } = useTableColumns();
  const sortId = useId();
  const { isInDrawer } = useListDrawerContext();
  const pathname = usePathname();
  const inTrash = pathname.endsWith("/trash");
  const total = data?.totalDocs ?? 0;
  const filtered = hasFilter(query.where);
  const search = typeof query.search === "string" ? query.search.trim() : "";

  /**
   * On a page of its own the list is simply opened again: Payload's search field
   * keeps its text for a moment, and would otherwise search for it once more.
   */
  const clear = () => (isInDrawer ? void refineListData({ page: 1, search: "", where: {} }) : window.location.assign(pathname));

  const views = [
    { label: "All", where: undefined },
    { label: "Published", where: only("_status", "published") },
    // A published entry with newer changes counts here too: its latest version is a draft.
    { label: "Drafts and changes", where: only("_status", "draft") },
    ...(incomplete ? [{ label: "Incomplete", where: only("incomplete", true) }] : []),
  ];
  const { hint, many, one } = lists[collectionSlug];
  const active = (columns ?? []).filter((column) => column.active && column.accessor !== "_select");
  const orders = active
    .filter(canSort)
    .flatMap((column) => {
      const name = column.accessor.replaceAll("-", ".");
      const [up, down] = directions[column.field.type] ?? ["A to Z", "Z to A"];
      return [
        { value: name, label: `${labelOf(column)}, ${up}` },
        { value: `-${name}`, label: `${labelOf(column)}, ${down}` },
      ];
    });
  const sort = String(query.sort ?? "");
  /** On a phone each row is a card: this names the values in it. The first is its heading, and a status speaks for itself. */
  const names = active.slice(1).filter(({ accessor }) => accessor !== "_status").map((column) => `.collection-list--${collectionSlug} .cell-${column.accessor.replaceAll(".", "__")}{--escdu-name:${JSON.stringify(`${column.accessor === "incomplete" ? "Details" : labelOf(column)}: `)}}`).join("");

  return (
    <div className="escdu-listbar">
      <style>{`.collection-list--${collectionSlug}{--escdu-hint:${JSON.stringify(hint)}}${names}`}</style>
      {!inTrash && (
        <div className="escdu-listbar__views" role="group" aria-label="Show">
          {views.map(({ label, where }) => (
            <button
              key={label}
              type="button"
              aria-pressed={where ? plain(query.where) === plain(where) : !filtered}
              onClick={() => void refineListData({ page: 1, where: where ?? {} })}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <p role="status">
        {total} {total === 1 ? one : many}
        {search && ` with “${search}”`}
        {filtered && `${search ? "," : ""} filtered`}
      </p>
      {(search || filtered) && (
        <button type="button" className="escdu-listbar__clear" onClick={clear}>
          Clear {search ? (filtered ? "search and filters" : "search") : "filters"}
        </button>
      )}
      {total > 1 && (
        <div className="escdu-listbar__sort">
          <label htmlFor={sortId}>Sort by</label>
          <select id={sortId} value={orders.some(({ value }) => value === sort) ? sort : ""} onChange={(event) => void handleSortChange?.(event.target.value)}>
            {!orders.some(({ value }) => value === sort) && <option value="">Usual order</option>}
            {orders.map(({ label, value }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
