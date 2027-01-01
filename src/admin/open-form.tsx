"use client";

import { useDocumentInfo, useForm } from "@payloadcms/ui";
import type { FormState, ServerFunctionClient } from "payload";
import { deepCopyObjectSimpleWithoutReactComponents } from "payload/shared";
import { useEffect } from "react";
import { useSaveAfterRefusal } from "./fields/use-refused";

/*
 * Keeps the lists of the editor right while the server is still answering.
 *
 * After every pause in typing Payload sends the form to the server, and puts the
 * answer into the form by the position of each row. If a row was added or removed
 * meanwhile, those positions are wrong: a removed row came back when it was saved,
 * an empty row appeared, or a new row showed no fields. Payload does not ask
 * again by itself, because it then takes the changed form for the checked one.
 *
 * So an answer about lists that have changed is not used, and the question is
 * asked again about the form as it is now. Found with Payload 3.97. See the
 * README, "Before updating Payload".
 */

type Editor = { getFields: () => FormState; id?: number | string; slug?: string };
type Question = { data?: unknown; formState?: FormState; id?: number | string; renderAllFields?: boolean; schemaPath?: string };

const editors = new Set<Editor>();
/** Somebody would have to change a list again each time. The next change then brings a new question. */
const TRIES = 5;

/** In every editor, above the form. Shows nothing. Also keeps "Save Draft" usable after a refusal. */
export function OpenForm() {
  const { collectionSlug, globalSlug, id } = useDocumentInfo();
  const { getFields } = useForm();
  useSaveAfterRefusal();
  const slug = collectionSlug ?? globalSlug;
  useEffect(() => {
    const editor = { getFields, id, slug };
    editors.add(editor);
    return () => void editors.delete(editor);
  }, [getFields, id, slug]);
  return null;
}

/** Which rows each list has, in their order. */
const rowsOf = (fields: FormState) =>
  new Map(Object.entries(fields).flatMap(([path, field]) => (field.rows?.length ? [[path, field.rows.map(({ id }) => id).join()] as const] : [])));
function sameRows(one: FormState, other: FormState) {
  const [a, b] = [rowsOf(one), rowsOf(other)];
  return a.size === b.size && [...a].every(([path, rows]) => b.get(path) === rows);
}

/** Asks about the form, and again if its lists changed before the answer came. Other questions are passed on. */
export async function askAboutForm(ask: ServerFunctionClient, request: Parameters<ServerFunctionClient>[0]) {
  let { args } = request;
  let answer = await ask(request);
  // The answer after saving has the saved entry with it. The form is locked until then, so nothing can have changed.
  const { data, formState, id, renderAllFields, schemaPath } = args as Question;
  if (!formState || data || renderAllFields !== false) return answer;
  let asked = formState;
  for (let i = 0; i < TRIES; i++) {
    // The one opened last, if the same entry is open twice.
    const editor = [...editors].findLast((one) => one.slug === schemaPath && one.id === id);
    if (!editor || sameRows(asked, editor.getFields())) return answer;
    asked = deepCopyObjectSimpleWithoutReactComponents(editor.getFields(), { excludeFiles: true });
    args = { ...args, formState: asked };
    answer = await ask({ ...request, args });
  }
  return answer && typeof answer === "object" ? { ...answer, state: null } : answer;
}
