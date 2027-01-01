"use client";

import { useEffect, useRef, useTransition } from "react";
import { RotateCw } from "lucide-react";
import { StatusPage } from "@/components/layout/status-page";

/** In production Next.js gives the browser only this number, which is also in the server's log. Nothing else about an error is ever shown. */
const referenceOf = (error: unknown) => (typeof error === "object" && error !== null && "digest" in error && /^[\w-]{1,40}$/.test(String(error.digest)) ? String(error.digest) : undefined);

/** When a page cannot be shown. The menu and the footer stay around it. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const [waiting, start] = useTransition();
  const notice = useRef<HTMLDivElement>(null);
  const reference = referenceOf(error);
  useEffect(() => notice.current?.focus(), []);

  return (
    <div ref={notice} tabIndex={-1} role="alert" className="outline-none">
      <StatusPage label="Something went wrong" title="This page cannot be shown right now." text="The problem is on our side, and it is often over after a moment. Nothing you did caused it.">
        <button
          type="button"
          disabled={waiting}
          onClick={() => start(retry)}
          className="inline-flex items-center gap-3 rounded-full bg-forest px-6 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 hover:bg-forest-deep disabled:cursor-wait disabled:opacity-70"
        >
          {waiting ? "Trying again …" : "Try again"}
          <RotateCw aria-hidden="true" className={`size-4 ${waiting ? "motion-safe:animate-spin" : ""}`} />
        </button>
      </StatusPage>
      {reference && <p className="container-x bg-ivory py-5 text-sm text-charcoal/75">If you write to us about this, please name this number: {reference}</p>}
    </div>
  );
}
