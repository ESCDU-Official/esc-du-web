import { toWords, ValidationError, type AfterErrorHook, type PayloadRequest } from "payload";

export type Reason = {
  label: string;
  message: string;
  /** The same in a sentence without a colon, where the message has one: Payload cuts a notice there, to make a list. */
  notice?: string;
  path: string;
};

/**
 * Refuses a save. Payload's notice only names the fields, and the reason at a
 * field is not shown for a draft, or once another tab is opened. So a single
 * reason is given in the notice itself. Several are listed: see `explainRefusal`.
 */
export function refusal(collection: string, reasons: Reason[], req: PayloadRequest) {
  const errors = reasons.map(({ label, message, path }) => ({ label, message, path }));
  const error = new ValidationError({ collection, errors, req }, req.t);
  const [{ label, message, notice }] = reasons;
  if (reasons.length === 1) error.message = notice ?? `${label}. ${message}`;
  return error;
}

type FieldError = ValidationError["data"]["errors"][number];

/** What the editor calls the field. Errors about files name only the place, such as "photos.0.image": "Photos 1 Image". */
export const fieldName = ({ label, path }: FieldError) =>
  typeof label === "string" && label ? label : path.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) + 1 : toWords(part))).join(" ");

const LISTED = 5;

/**
 * Adds the reasons to every other refusal of a save, in all editors: Payload's
 * own notice says "The following field is invalid: Title" and no more. It makes
 * a list of what follows the colon, parted at the commas.
 */
export const explainRefusal: AfterErrorHook = ({ error, req, result }) => {
  if (!(error instanceof ValidationError) || !result?.errors?.length) return;
  const { errors } = error.data;
  // A refusal that has its own words already.
  if (!errors?.length || !error.message.startsWith(req.t("error:followingFieldsInvalid", { count: errors.length }))) return;
  const reason = (one: FieldError) => one.message.trim().replace(/\.$/, "");
  const [first, ...more] = errors;
  const message = more.length
    ? `Not saved. Please look at these fields:${[
        ...errors.slice(0, LISTED).map((one) => `${fieldName(one)} – ${reason(one)}`.replaceAll(",", ";")),
        ...(errors.length > LISTED ? [`and ${errors.length - LISTED} more`] : []),
      ].join(",")}`
    : `${fieldName(first)}. ${reason(first)}.`.replaceAll(": ", " – ").replace(" > ", " → ");
  return { response: { ...result, errors: [{ ...result.errors[0], message }, ...result.errors.slice(1)] } };
};
