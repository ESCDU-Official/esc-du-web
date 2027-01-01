import { createHmac } from "node:crypto";
import type { PayloadRequest } from "payload";
import { after } from "next/server";
import type { Media } from "@/payload-types";
import { afterCommit } from "./after-commit";

/*
 * The resized copies of photographs, and what becomes of them when a photograph
 * is taken off the website.
 *
 * Pages show resized copies, which the image optimizer keeps. When a copy is
 * old, the optimizer asks for the photograph again, but if the answer is "not
 * found" it keeps the old copy, and would do so for ever. Therefore:
 *
 * 1. A photograph that is not public is answered with a plain picture, which
 *    replaces the old copy. Only at the addresses that pages use, which carry
 *    "v". The file itself still answers that it does not exist.
 * 2. On Vercel, the copies are deleted at once when the photograph changes.
 * 3. "v" changes whenever the photograph is saved, so one that is published
 *    again never meets the plain picture in the place of its old copies.
 * 4. "v" is signed. Otherwise anybody could invent any number of addresses for
 *    one photograph, each resized and counted in Vercel's monthly quota.
 */

const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const signature = (path: string, time: string) =>
  createHmac("sha256", process.env.PAYLOAD_SECRET ?? "").update(`photo ${fileName(path)} ${time}`).digest("base64url").slice(0, 12);

/** The address of a photograph in a page. `grid`: the smaller file for the Gallery. */
export function photoAddress({ updatedAt, url }: Pick<Media, "updatedAt" | "url">, grid = false) {
  const time = new Date(updatedAt).getTime().toString(36);
  return `${url}?${grid ? "size=grid&" : ""}v=${time}.${signature(url ?? "", time)}`;
}

/** Whether a visitor asks for a photograph at an address with a query that no page has ever used. */
export function isInvented(request: Request) {
  const { pathname, search } = new URL(request.url);
  if (!pathname.startsWith("/api/media/file/") || !search || /(?:^|;\s*)payload-token=/.test(request.headers.get("cookie") ?? "")) return false;
  const [, time, signed] = /^\?(?:size=grid&)?v=([a-z0-9]+)\.([\w-]+)$/.exec(search) ?? [];
  return !time || signed !== signature(pathname, time);
}

/** A few pixels in the grey of an empty picture frame (`bg-sage`). */
const PLAIN = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGN48eopSYhhVMOohuGrAQB8aLcfmT/J1QAAAABJRU5ErkJggg==", "base64");

/** In the place of "not found", and the same whether the photograph is a draft, deleted, or never existed. Errors stay errors. */
export function plainPicture(request: Request, response: Response) {
  const { pathname, searchParams } = new URL(request.url);
  if (!pathname.startsWith("/api/media/file/") || !searchParams.has("v") || ![401, 403, 404].includes(response.status)) return response;
  return new Response(PLAIN, { headers: { "Cache-Control": "private, no-store", "Content-Type": "image/png", "X-Content-Type-Options": "nosniff" } });
}

type Purge = { dangerouslyDeleteBySrcImage?: (src: string[]) => Promise<void> };
/** Vercel's answer to one request with too many addresses is not documented, so they go in small groups. */
const AT_ONCE = 16;
const AGAIN_MS = 10_000;

/** The same call as `dangerouslyDeleteBySrcImage` in the package @vercel/functions. Nothing on other servers. */
async function purge(addresses: string[]) {
  const context = (globalThis as { [key: symbol]: { get?: () => { purge?: Purge } | undefined } | undefined })[Symbol.for("@vercel/request-context")]?.get?.();
  if (!context?.purge?.dangerouslyDeleteBySrcImage) return;
  for (let i = 0; i < addresses.length; i += AT_ONCE) await context.purge.dangerouslyDeleteBySrcImage(addresses.slice(i, i + AT_ONCE));
}

type Saved = { filename?: unknown; updatedAt?: unknown } | null | undefined;

/** Deletes the copies of a photograph that was public until now. Those of one save go together, after it is committed. */
export async function forgetCopies(req: PayloadRequest, before: Saved) {
  if (!before?.filename || !before.updatedAt) return;
  const photo = { updatedAt: before.updatedAt as string, url: `/api/media/file/${encodeURIComponent(String(before.filename))}` };
  const old = (req.context.oldCopies ??= new Set()) as Set<string>;
  old.add(photoAddress(photo)).add(photoAddress(photo, true));
  await afterCommit(req, "delete resized copies", async () => {
    const addresses = [...old];
    old.clear();
    // Once more a little later, for a copy that was being made during the save.
    after(async () => {
      await new Promise((resolve) => setTimeout(resolve, AGAIN_MS));
      await purge(addresses).catch((err) => req.payload.logger.error({ err, msg: "Resized copies could not be deleted" }));
    });
    await purge(addresses);
  });
}
