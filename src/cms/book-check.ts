import { APIError, type Endpoint } from "payload";
import { isbnKey } from "../content/books";
import { ALIKE, likeness } from "../content/resources";
import type { Found } from "./resource-check";

const MOST = 4;
const text = (value: unknown, length: number) => (typeof value === "string" ? value.trim().slice(0, length) : "");

/**
 * Books that exist already with the same ISBN or almost the same title, for the
 * notes under those fields. Another edition has the same title, so its edition,
 * year and author are named. Nothing is refused here: `keepApart` does that.
 */
export const bookLookAlikes: Endpoint = {
  path: "/look-alikes",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const asked = ((await req.json?.().catch(() => null)) ?? {}) as { id?: unknown; isbn?: unknown; title?: unknown };
    const [id, isbn, title] = [text(asked.id, 40), isbnKey(asked.isbn), text(asked.title, 250)];
    if (!isbn && title.length < 3) return Response.json({ found: [] });

    const { docs } = await req.payload.find({
      collection: "books",
      depth: 0,
      draft: true,
      overrideAccess: false,
      pagination: false,
      req,
      select: { authors: true, deletedAt: true, edition: true, isbn: true, publisher: true, title: true, year: true },
      trash: true,
      user: req.user,
    });
    const { admin } = req.payload.config.routes;
    const found: (Found & { score: number })[] = docs.flatMap((doc) => {
      if (doc.id === id) return [];
      const same = Boolean(isbn) && isbnKey(doc.isbn) === isbn;
      const score = same ? 2 : title ? likeness(title, doc.title ?? "") : 0;
      if (score < ALIKE) return [];
      const details = [doc.authors?.map(({ name }) => name).filter(Boolean).join(", "), doc.edition, doc.publisher, doc.year, doc.deletedAt && "in the trash"];
      return [{ title: doc.title || "Untitled", where: details.filter(Boolean).join(", "), href: `${admin}/collections/books/${doc.deletedAt ? "trash/" : ""}${doc.id}`, kind: same ? "same" : "alike", score }];
    });
    found.sort((a, b) => b.score - a.score);
    return Response.json({ found: found.slice(0, MOST).map(({ href, kind, title, where }) => ({ href, kind, title, where })) });
  },
};
