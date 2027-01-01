/**
 * How much the API reads before it knows who is asking.
 *
 * Payload reads a whole JSON request first and refuses it afterwards, whatever
 * its size. A visitor can only sign in, which takes a few hundred characters,
 * so anything longer is refused unread. Somebody who seems to be signed in may
 * send as much as the largest form of the admin. That is checked by Payload.
 *
 * Forms of a signed-in administrator are left alone: Payload has its own limit
 * for their text (1 MB, see form-limits.ts), and without cloud storage they
 * carry the files. Photographs and PDFs never come this way in production.
 *
 * On Vercel nothing above 4.5 MB arrives at all, and how often somebody may ask
 * can only be limited there: see section 6 of docs/deployment-guide.md.
 */
import { FORM_LIMIT } from "./form-limits";

export const VISITOR_LIMIT = 100 * 1024;

const refused = () => Response.json({ errors: [{ message: "This request is too large." }] }, { status: 413, headers: { Connection: "close" } });

/** The request to go on with, or the refusal. */
export async function withinLimit(request: Request): Promise<Request | Response> {
  const { body, headers } = request;
  if (!body) return request;
  const signedIn = headers.has("authorization") || /(?:^|;\s*)payload-token=/.test(headers.get("cookie") ?? "");
  const isForm = headers.get("content-type")?.startsWith("multipart/");
  if (signedIn && isForm) return request;
  const limit = signedIn ? FORM_LIMIT : VISITOR_LIMIT;

  const announced = headers.get("content-length");
  if (announced) return Number(announced) > limit ? refused() : request;

  // Sent in pieces, without saying how long it will be.
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.length;
    if (size > limit) {
      await reader.cancel();
      return refused();
    }
    parts.push(part.value);
  }
  return new Request(request.url, { body: Buffer.concat(parts), headers, method: request.method, signal: request.signal });
}
