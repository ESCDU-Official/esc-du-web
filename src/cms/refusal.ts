import { ValidationError, type PayloadRequest } from "payload";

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
 * reason is given in the notice itself. Several are listed by field, as usual.
 */
export function refusal(collection: string, reasons: Reason[], req: PayloadRequest) {
  const errors = reasons.map(({ label, message, path }) => ({ label, message, path }));
  const error = new ValidationError({ collection, errors, req }, req.t);
  const [{ label, message, notice }] = reasons;
  if (reasons.length === 1) error.message = notice ?? `${label}. ${message}`;
  return error;
}
