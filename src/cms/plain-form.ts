import type { Field } from "payload";

/** "publicationDate" is shown as "Publication date", like the labels that are written out. Payload would make it "Publication Date". */
function plainLabel(name: string) {
  const words = name.replace(/([a-z\d])([A-Z])/g, "$1 $2").toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}

/** Gives every field without a label of its own one in the same style, also in groups, lists and tabs. */
export const plainLabels = (fields: Field[]): Field[] =>
  fields.map((field): Field => {
    if (field.type === "tabs") return { ...field, tabs: field.tabs.map((tab) => ({ ...tab, fields: plainLabels(tab.fields) })) };
    const labelled = "name" in field && field.type !== "ui" && !("label" in field) && /[A-Z]/.test(field.name) ? ({ ...field, label: plainLabel(field.name) } as Field) : field;
    return "fields" in labelled ? ({ ...labelled, fields: plainLabels(labelled.fields) } as Field) : labelled;
  });

/** Values that the website works out for itself are of no use as a column or filter, unless the list shows them from the start. */
export const withoutInternals = (fields: Field[], shown: string[] = []): Field[] =>
  fields.map((field) => ("name" in field && field.type !== "ui" && field.admin?.hidden && !shown.includes(field.name) ? ({ ...field, admin: { ...field.admin, disableListColumn: true, disableListFilter: true } } as Field) : field));

/** The names under which a tab keeps its values in the form. */
const namesIn = (fields: Field[]): string[] =>
  fields.flatMap((field) => {
    if ("name" in field && field.name) return field.type === "ui" ? [] : [field.name];
    if (field.type === "tabs") return field.tabs.flatMap((tab) => ("name" in tab && tab.name ? [tab.name] : namesIn(tab.fields)));
    return "fields" in field ? namesIn(field.fields) : [];
  });

/**
 * Puts a list of the tabs above them, for small screens: see admin/fields/sections.tsx.
 * Payload names a row of tabs after its place among the fields.
 */
export function withSections(fields: Field[]): Field[] {
  const at = fields.findIndex(({ type }) => type === "tabs");
  const row = fields[at];
  if (row?.type !== "tabs" || row.tabs.length < 2) return fields;
  const sections = row.tabs.map((tab) => {
    const name = "name" in tab && tab.name ? tab.name : undefined;
    return { label: typeof tab.label === "string" ? tab.label : plainLabel(name ?? ""), names: name ? [name] : namesIn(tab.fields) };
  });
  const picker: Field = { name: "sections", type: "ui", admin: { disableListColumn: true, components: { Field: { path: "/admin/fields/sections#Sections", clientProps: { sections, tabs: `_index-${at + 1}` } } } } };
  return fields.toSpliced(at, 0, picker);
}
