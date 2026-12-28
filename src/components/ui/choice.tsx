import { ChevronDown } from "lucide-react";

/** A native list of choices, so that it works with every keyboard, screen reader and phone. */
export function Choice({ all, label, onChange, options, value }: { all: string; label: string; onChange: (value: string | null) => void; options: { label: string; value: string }[]; value: string | null }) {
  return (
    <label className="relative inline-flex max-w-full">
      <span className="sr-only">{label}</span>
      <select
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        className={`max-w-full cursor-pointer appearance-none truncate rounded-full border py-2.5 pr-10 pl-5 text-sm transition-colors duration-300 hover:border-forest ${value ? "border-forest bg-forest text-ivory" : "border-charcoal/45 bg-ivory text-charcoal"}`}
      >
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className={`pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 ${value ? "text-ivory" : "text-charcoal/60"}`} />
    </label>
  );
}
