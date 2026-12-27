"use client";

import { Button, ConfirmationModal, toast, useConfig, useDocumentInfo, useModal } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import { previewUrl } from "../../cms/preview-url";
import type { FeedReply } from "../../cms/publication-feed";

const MODAL = "publications-on-homepage";

/** Switches the homepage from the sample issues to the published ones. Separate from saving and publishing this page. */
export function PublicationFeedPanel() {
  const { lastUpdateTime } = useDocumentInfo();
  const { config } = useConfig();
  const { openModal } = useModal();
  const [reply, setReply] = useState<FeedReply | null>(null);
  const base = `${config.routes.api}/globals/publication-series`;

  const load = useCallback(
    () =>
      fetch(`${base}/feed`, { credentials: "include" })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
    [base],
  );
  useEffect(() => {
    let open = true;
    void load().then((answer) => open && setReply(answer));
    return () => {
      open = false;
    };
  }, [lastUpdateTime, load]);

  if (!reply) return null;
  const { active, published } = reply;

  async function confirm() {
    const response = await fetch(`${base}/show-on-homepage`, { method: "POST", credentials: "include" });
    const answer = await response.json().catch(() => null);
    if (response.ok) toast.success(answer?.message);
    else toast.error(answer?.errors?.[0]?.message ?? "The homepage could not be changed. Please try again.");
    setReply(await load());
  }

  return (
    <section className="escdu-uses" aria-labelledby="escdu-feed">
      <h3 id="escdu-feed">On the homepage</h3>
      <p>
        <span className="escdu-status" data-status={active ? "Published" : undefined}>
          {active ? "Shows published volumes" : "Shows samples"}
        </span>
      </p>
      <p>
        {active
          ? "The latest volumes of both series appear by themselves when you publish them."
          : published
            ? `The homepage still shows sample issues. You have ${published} published ${published === 1 ? "volume" : "volumes"}.`
            : "The homepage shows sample issues. Publish at least one volume to replace them."}
      </p>
      {!active && published > 0 && (
        <Button buttonStyle="secondary" size="medium" onClick={() => openModal(MODAL)}>
          Show published volumes on the homepage
        </Button>
      )}
      {!active && published > 0 && (
        <>
          <Button el="anchor" url={previewUrl("publications-on-homepage")} newTab buttonStyle="secondary" size="medium">
            Preview on homepage
          </Button>
          <p>Only you see the preview, and nothing is published.</p>
        </>
      )}
      <ConfirmationModal
        modalSlug={MODAL}
        heading="Show your published volumes on the homepage?"
        confirmLabel="Yes, show them"
        confirmingLabel="Changing…"
        onConfirm={confirm}
        body={
          <ul className="escdu-effects">
            <li>The sample issues leave the homepage at once, and never return.</li>
            <li>New volumes then appear there as soon as you publish them.</li>
            <li>No draft is published: not of a volume, not of these descriptions, and not of the Homepage.</li>
          </ul>
        }
      />
    </section>
  );
}
