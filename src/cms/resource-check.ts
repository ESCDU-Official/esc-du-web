import { APIError, type Endpoint, type PayloadRequest } from "payload";
import { ALIKE, likeness, resourceSections, type ResourceSection } from "../content/resources";
import { linkKey } from "./link-key";

/** `same` would be refused when it is saved. The others are only a question to the editor. */
export type Found = { title: string; where: string; href: string; kind: "alike" | "elsewhere" | "same" };

type Asked = { id?: unknown; link?: unknown; pdf?: unknown; title?: unknown };
type Row = { id: string; deletedAt?: string | null; link?: string | null; pdf?: unknown; readingLink?: string | null; section?: ResourceSection; title?: string | null };

const MOST = 4;
const text = (value: unknown, length: number) => (typeof value === "string" ? value.trim().slice(0, length) : "");

/** The latest version of every resource, volume and Digest edition, with only what is compared. */
async function readAll(req: PayloadRequest) {
  const all = { depth: 0, draft: true, overrideAccess: false, pagination: false, req, trash: true, user: req.user } as const;
  const volume = { deletedAt: true, pdf: true, readingLink: true, title: true } as const;
  const [resources, publications, editions] = await Promise.all([
    req.payload.find({ ...all, collection: "resources", select: { deletedAt: true, link: true, pdf: true, section: true, title: true } }),
    req.payload.find({ ...all, collection: "publications", select: volume }),
    req.payload.find({ ...all, collection: "monthly-digest", select: volume }),
  ]);
  return [
    { collection: "resources", label: "Resources", docs: resources.docs as Row[] },
    { collection: "publications", label: "Publications", docs: publications.docs as Row[] },
    { collection: "monthly-digest", label: "Monthly Digest", docs: editions.docs as Row[] },
  ];
}

/**
 * What exists already with the same PDF, the same link or almost the same title.
 * For the notes under those fields. Nothing is refused here: `keepApart` does
 * that when a resource is saved.
 */
export const lookAlikes: Endpoint = {
  path: "/look-alikes",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const asked = ((await req.json?.().catch(() => null)) ?? {}) as Asked;
    const [id, pdf, title] = [text(asked.id, 40), text(asked.pdf, 40), text(asked.title, 250)];
    const link = linkKey(text(asked.link, 500));
    if (!pdf && !link && title.length < 5) return Response.json({ found: [] });

    const { admin } = req.payload.config.routes;
    const found: (Found & { score: number })[] = [];
    for (const { collection, docs, label } of await readAll(req)) {
      const own = collection === "resources";
      for (const doc of docs) {
        if (own && doc.id === id) continue;
        const same = (pdf && doc.pdf === pdf) || (link && linkKey(own ? doc.link : doc.readingLink) === link);
        const score = same ? 2 : title ? likeness(title, doc.title ?? "") : 0;
        if (score < ALIKE) continue;
        found.push({
          title: doc.title || "Untitled",
          where: `${own && doc.section ? resourceSections[doc.section].label : label}${doc.deletedAt ? ", in the trash" : ""}`,
          href: `${admin}/collections/${collection}/${doc.deletedAt ? "trash/" : ""}${doc.id}`,
          kind: !own ? "elsewhere" : same ? "same" : "alike",
          score,
        });
      }
    }
    found.sort((a, b) => b.score - a.score);
    return Response.json({ found: found.slice(0, MOST).map(({ href, kind, title, where }) => ({ href, kind, title, where })) });
  },
};
