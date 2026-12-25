import type { AnnouncementSummary } from "@/lib/cms/queries";

/** Category, date and deadline, in the same order everywhere. */
export function AnnouncementMeta({ announcement: a }: { announcement: AnnouncementSummary }) {
  return (
    <p lang="en" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-charcoal/65">
      {a.pinned && <span className="rounded-full bg-forest px-3 py-1 text-xs font-medium text-ivory">Pinned</span>}
      {a.draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
      <span className="font-medium text-forest">{a.category}</span>
      <time dateTime={a.date}>{a.dateLabel}</time>
      {a.deadlineLabel && (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${a.closed ? "bg-charcoal/40" : "bg-crimson"}`} />
          {a.closed ? "Closed" : "Open until"} {a.deadlineLabel}
        </span>
      )}
    </p>
  );
}
