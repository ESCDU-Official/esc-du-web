"use client";

import { useFormFields, useFormSubmitted, useTabsField } from "@payloadcms/ui";
import { useId } from "react";

/** One tab of the editor: what it is called, and the fields in it. */
type Section = { label: string; names: string[] };

/**
 * On a small screen, in the place of the tabs: one line that says which section
 * is open, and lists the others. The tabs themselves stay in the page, hidden,
 * and both follow the same state of the form, so nothing else changes.
 */
export function Sections({ sections, tabs }: { sections: Section[]; tabs: string }) {
  const id = useId();
  const { activeTab, setActiveTab } = useTabsField({ path: tabs });
  const refused = useFormSubmitted();
  // One text, so typing only draws this again when the answer changes.
  const wrong = useFormFields(([fields]) => {
    if (!refused) return "";
    const names = new Set(Object.entries(fields).flatMap(([path, field]) => (field.valid === false ? [path.split(".")[0]] : [])));
    return sections.flatMap((section, i) => (section.names.some((name) => names.has(name)) ? [i] : [])).join();
  }).split(",");
  const open = typeof activeTab === "string" ? sections.findIndex(({ names }) => names[0] === activeTab) : (activeTab ?? 0);
  const elsewhere = wrong.filter((i) => i && Number(i) !== open).length;

  return (
    <div className="escdu-sections">
      <label htmlFor={id}>
        Section {open + 1} of {sections.length}
      </label>
      <select id={id} value={open} onChange={(event) => setActiveTab(Number(event.target.value))}>
        {sections.map(({ label }, i) => (
          <option key={label} value={i}>
            {label}
            {wrong.includes(String(i)) && " – please correct"}
          </option>
        ))}
      </select>
      {elsewhere > 0 && <p>Also to correct: {wrong.filter((i) => i && Number(i) !== open).map((i) => sections[Number(i)].label).join(", ")}</p>}
    </div>
  );
}
