"use client";

import { Button, ConfirmationModal, toast, useConfig, useDocumentInfo, useModal } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import { previewUrl } from "../../cms/preview-url";
import type { Standing, StandingReply } from "../../cms/current-committee";

const MODAL = "make-committee-current";

const explain: Record<Standing, { label: string; text: string }> = {
  current: {
    label: "Current committee",
    text: "Shown on the homepage and the Executive Committee page. It cannot be unpublished or deleted until another committee takes over.",
  },
  former: { label: "Former committee", text: "Shown in the Hall of Fame." },
  waiting: {
    label: "Published, waiting",
    text: "Its term is later than the current committee’s, so the website does not show it or its photographs yet. Make it current when it takes office.",
  },
  unchosen: {
    label: "Published, not shown yet",
    text: "No committee is current yet, so nobody can see this one. Make the committee in office current first, then publish the earlier ones one by one.",
  },
  private: {
    label: "Not public",
    text: "Nobody can see this committee. Publish it first; that alone does not change who is in office.",
  },
};

/** Says where this committee appears, and hands over to it when the administrator decides so. */
export function CommitteeStanding() {
  const { id, lastUpdateTime } = useDocumentInfo();
  const { config } = useConfig();
  const { openModal } = useModal();
  const [reply, setReply] = useState<StandingReply | null>(null);
  const base = `${config.routes.api}/committees/${id}`;

  const load = useCallback(async () => {
    const response = await fetch(`${base}/standing`, { credentials: "include" });
    if (response.ok) setReply(await response.json());
  }, [base]);

  // Publishing changes the answer, so it is asked again after every save.
  useEffect(() => {
    if (!id) return;
    let open = true;
    fetch(`${base}/standing`, { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((answer) => open && setReply(answer))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [base, id, lastUpdateTime]);

  if (!id || !reply) return null;
  const { address, current, hides, standing } = reply;
  const { label, text } = explain[standing];

  async function confirm() {
    const response = await fetch(`${base}/make-current`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ replaces: current?.id ?? null }),
    });
    const answer = await response.json().catch(() => null);
    if (response.ok) toast.success(answer?.message);
    else toast.error(answer?.errors?.[0]?.message ?? "The committee could not be changed. Please try again.");
    await load();
  }

  return (
    <section className="escdu-uses" aria-labelledby="escdu-standing">
      <h3 id="escdu-standing">Place on the website</h3>
      <p>
        <span className="escdu-status" data-status={standing === "current" ? "Published" : undefined}>
          {label}
        </span>
      </p>
      <p>{text}</p>
      {address && <p>Its address, /hall-of-fame/{address}, is permanent. It stays the same when the years are corrected.</p>}
      {standing !== "current" && standing !== "private" && (
        <Button buttonStyle="secondary" size="medium" onClick={() => openModal(MODAL)}>
          Make this the current committee
        </Button>
      )}
      <Button el="anchor" url={previewUrl("committee-on-homepage", id)} newTab buttonStyle="secondary" size="medium">
        Preview on homepage
      </Button>
      <p>Shows the last saved draft in the Committee section. Only you see it, and nothing is published.</p>
      <ConfirmationModal
        modalSlug={MODAL}
        heading="Make this the current committee?"
        confirmLabel="Yes, make it current"
        confirmingLabel="Changing…"
        onConfirm={confirm}
        body={
          <ul className="escdu-effects">
            <li>
              {current
                ? `It replaces “${current.title}” on the homepage and the Executive Committee page at once.`
                : "It appears on the homepage and the Executive Committee page at once, and the sample members are gone for good."}
            </li>
            {current && (
              <li>
                {current.staysVisible
                  ? `“${current.title}” stays published and moves to the Hall of Fame. Nothing in it changes.`
                  : `“${current.title}” has a later term, so the website stops showing it. Nothing in it changes.`}
              </li>
            )}
            {hides.length > 0 && (
              <li>These have later terms and leave the Hall of Fame: {hides.map((title) => `“${title}”`).join(", ")}.</li>
            )}
            <li>Only the published version is used. No draft of any page is published.</li>
          </ul>
        }
      />
    </section>
  );
}
