"use client";

import { ButtonLink } from "@/components/ui/button";
import { momentsOf, phaseLabels, phaseOf, type Registration, type SummitDates } from "@/content/summits";
import { useNow } from "@/lib/use-now";

/*
 * What changes with the clock while a page stays open. The rules are those of
 * content/summits.ts. A link that is of no more use is not in the page at all.
 */

type Clock = { builtAt: number; dates: SummitDates };
const usePhase = ({ builtAt, dates }: Clock) => phaseOf(dates, useNow(momentsOf(dates), builtAt));

/** Where this Summit stands, on a dark ground. */
export function LiveStatus(clock: Clock) {
  const phase = usePhase(clock);
  const strong = phase !== "past";
  return (
    <span className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-sm font-medium ${strong ? "border-ivory bg-ivory text-charcoal" : "border-ivory/40 text-ivory"}`}>
      {strong && <span aria-hidden="true" className={`size-2 rounded-full ${phase === "upcoming" ? "bg-leaf" : "bg-crimson"}`} />}
      {phaseLabels[phase]}
    </span>
  );
}

/** The way to register, for the Summit or for one competition. Says nothing once the Summit is over. */
export function LiveRegistration({ label, on, registration, ...clock }: Clock & { label: string; on: "dark" | "light"; registration: Registration }) {
  const closes = registration.state === "open" ? registration.closes : undefined;
  const now = useNow([...momentsOf(clock.dates), ...(closes ? [closes] : [])], clock.builtAt);
  const phase = phaseOf(clock.dates, now);
  // Also of a cancelled one nobody needs to hear this for ever.
  if (registration.state === "none" || phase === "past" || now >= (momentsOf(clock.dates).at(-1) ?? Infinity)) return null;

  const open = registration.state === "open" && now < registration.closes;
  const deadline = "deadlineLabel" in registration ? registration.deadlineLabel : undefined;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      {open && (
        <ButtonLink href={registration.link} variant={on === "dark" ? "light" : "primary"}>
          {label}
        </ButtonLink>
      )}
      <p role="status" className={on === "dark" ? "text-ivory/80" : "text-charcoal/75"}>
        {open
          ? `Open${deadline ? ` until ${deadline}` : ""}`
          : registration.state === "stopped"
            ? "Registration is closed."
            : registration.state === "unavailable"
              ? "Registration is not open."
              : `Registration closed${deadline ? ` on ${deadline}` : ""}`}
      </p>
    </div>
  );
}

/** A link to take part online, until the Summit ends. */
export function JoinOnline({ href, label = "Join online", on, ...clock }: Clock & { href: string; label?: string; on: "dark" | "light" }) {
  if (usePhase(clock) === "past") return null;
  return (
    <ButtonLink href={href} variant={on === "dark" ? "ghost" : "outline"}>
      {label}
    </ButtonLink>
  );
}
