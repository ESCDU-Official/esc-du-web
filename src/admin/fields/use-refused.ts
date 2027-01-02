"use client";

import { useForm, useFormModified, useFormProcessing, useFormSubmitted } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

/** Payload looks for changes after 250 ms of rest. */
const NOTICED = 700;

/**
 * After publishing is refused, Payload takes the form for saved and disables
 * "Save draft". This keeps it usable.
 *
 * Not at once: the refusal would then count as a change of the form, which is
 * checked again field by field, and the reasons that only the whole entry can
 * give would disappear from the fields before anyone has read them. And only
 * once: who then discards the changes has nothing left to save.
 */
export function useSaveAfterRefusal() {
  const { setModified } = useForm();
  const modified = useFormModified();
  const processing = useFormProcessing();
  const refused = useFormSubmitted() && !processing;
  const done = useRef(false);
  useEffect(() => {
    if (!refused) done.current = false;
    if (!refused || modified || done.current) return;
    const later = setTimeout(() => {
      done.current = true;
      setModified(true);
    }, NOTICED);
    return () => clearTimeout(later);
  }, [modified, refused, setModified]);
}
