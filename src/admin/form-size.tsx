"use client";

import { ServerFunctionsProvider, toast, useServerFunctions } from "@payloadcms/ui";
import type { ServerFunctionClient } from "payload";
import { useMemo } from "react";
import { FORM_LIMIT } from "../cms/form-limits";
import { askAboutForm } from "./open-form";

/** Next.js writes the form a little longer than JSON does. */
const ROOM = 0.95;

const NOTICE =
  "This entry is very large. The editor can no longer check it while you work. Shorten it before you add rows or open the preview. A separate notice says whether it was saved.";

/**
 * Tells the administrator when a form has become too large to be checked.
 *
 * Next.js would refuse it, or not answer at all, and Payload shows neither: after
 * saving, the editor would seem to be saving for ever although the entry is
 * stored. So such a form is not sent, and Payload goes on without the answer.
 */
export function FormSize({ children }: { children: React.ReactNode }) {
  const { serverFunction } = useServerFunctions();
  const checked = useMemo<ServerFunctionClient>(
    () => {
      const ask: ServerFunctionClient = async (request) => {
        if (new Blob([JSON.stringify(request.args)]).size <= FORM_LIMIT * ROOM) return serverFunction(request);
        toast.warning(NOTICE, { id: "form-size", duration: 15_000 });
        return { state: null };
      };
      return (request) => (request.name === "form-state" ? askAboutForm(ask, request) : serverFunction(request));
    },
    [serverFunction],
  );
  return <ServerFunctionsProvider serverFunction={checked}>{children}</ServerFunctionsProvider>;
}
