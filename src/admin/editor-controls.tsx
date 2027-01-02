"use client";

import { PublishButton, useDocumentInfo, useFormInitializing, useFormModified, useFormProcessing } from "@payloadcms/ui";
import { useState } from "react";

/** "Publish" the first time, and "Publish changes" once there is something on the website to change. */
export function Publish() {
  const { hasPublishedDoc } = useDocumentInfo();
  return <PublishButton label={hasPublishedDoc ? "Publish changes" : "Publish"} />;
}

/**
 * Whether the last try to save or publish failed. Only an answer of the server
 * that it is stored moves `lastUpdateTime`, so a save that ended without it was
 * refused or never arrived. Payload itself takes a refused one for saved.
 */
function useFailed(modified: boolean, processing: boolean) {
  const { lastUpdateTime } = useDocumentInfo();
  const [last, setLast] = useState({ failed: false, modified, processing, since: lastUpdateTime });
  if (last.modified !== modified || last.processing !== processing) {
    const discarded = !processing && !last.processing && last.modified && !modified;
    const ended = last.processing && !processing;
    setLast({
      failed: ended ? lastUpdateTime === last.since : !processing && !discarded && last.failed,
      modified,
      processing,
      since: processing && !last.processing ? lastUpdateTime : last.since,
    });
  }
  return last.failed;
}

/**
 * Beside the buttons: whether anything would be lost by leaving. On a phone,
 * where the status of the entry scrolls away, a second line says what visitors
 * see. The two are never mixed: saving a draft does not publish it.
 */
export function SaveState() {
  const { globalSlug, hasPublishedDoc, id, isTrashed, unpublishedVersionCount } = useDocumentInfo();
  const modified = useFormModified();
  const processing = useFormProcessing();
  const initializing = useFormInitializing();
  const failed = useFailed(modified, processing);
  if (isTrashed || initializing) return null;
  const isNew = !id && !globalSlug;
  const [state, text] = processing ? ["busy", "Saving…"] : failed ? ["failed", "Not saved: last try failed"] : modified ? ["open", "Not saved yet"] : isNew ? ["new", "Nothing to save yet"] : ["done", "Saved"];
  const visitors = !hasPublishedDoc ? "Not on the website" : unpublishedVersionCount > 0 ? "Website: earlier version" : modified || failed ? "Website: unchanged" : "Website: up to date";
  return (
    <div className="escdu-savestate" data-state={state}>
      <span role="status">{text}</span>
      <small>{visitors}</small>
    </div>
  );
}
