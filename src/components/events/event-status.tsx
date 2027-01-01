"use client";

import { ButtonLink } from "@/components/ui/button";
import { statusAt, statusLabel, type EventSpan, type EventStatus } from "@/lib/event-times";
import { useNow } from "@/lib/use-now";

export function StatusPill({ label, status }: { label: string; status: EventStatus }) {
  const look = status === "past" ? "bg-charcoal/10 text-charcoal/75" : status === "ongoing" ? "bg-crimson-ink text-ivory" : "bg-forest text-ivory";
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${look}`}>{label}</span>;
}

/** The status of a single event, kept right while its page stays open. */
export function LiveStatus({ builtAt, span }: { builtAt: number; span: EventSpan }) {
  const status = statusAt(useNow([span.starts, span.ends], builtAt), span);
  return <StatusPill status={status} label={statusLabel(status, span)} />;
}

/**
 * How to take part. The buttons go when they stop being useful, also while the
 * page is open, so nobody follows a link that no longer accepts anyone.
 */
export function TakePart({
  builtAt,
  closes,
  deadlineLabel,
  onlineLink,
  registrationLink,
  span,
}: {
  builtAt: number;
  closes?: number;
  deadlineLabel?: string;
  onlineLink?: string;
  registrationLink?: string;
  span: EventSpan;
}) {
  const now = useNow([span.starts, span.ends, ...(closes ? [closes] : [])], builtAt);
  if (now >= span.ends) return <p className="text-charcoal/70">This event has ended.</p>;

  const open = Boolean(closes && now < closes);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      {open && registrationLink && <ButtonLink href={registrationLink}>Register</ButtonLink>}
      <p role="status" className="flex items-center gap-2.5 text-charcoal/70">
        {closes && <span aria-hidden="true" className={`size-1.5 rounded-full ${open ? "bg-crimson" : "bg-charcoal/40"}`} />}
        {!closes
          ? "No registration required"
          : open
            ? `Registration open${deadlineLabel ? ` until ${deadlineLabel}` : ""}`
            : `Registration closed${deadlineLabel ? ` on ${deadlineLabel}` : ""}`}
      </p>
      {onlineLink && (
        <ButtonLink href={onlineLink} variant="outline">
          Join online
        </ButtonLink>
      )}
    </div>
  );
}
