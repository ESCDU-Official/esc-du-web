import { APIError, commitTransaction, initTransaction, killTransaction, type Endpoint } from "payload";
import { claimRecords, isWriteConflict } from "./assets";
import { refreshWebsite } from "./publishing";

const BUSY = "Another change to the publications is being saved. Please try again in a moment.";
const published = { _status: { equals: "published" } };

export type FeedReply = { active: boolean; published: number };

/** What the panel in the editor shows. */
const getFeed: Endpoint = {
  path: "/feed",
  method: "get",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    const [{ active }, { totalDocs }] = await Promise.all([
      req.payload.findGlobal({ slug: "publication-feed", depth: 0, req }),
      req.payload.count({ collection: "publications", req, where: published }),
    ]);
    return Response.json({ active: Boolean(active), published: totalDocs } satisfies FeedReply);
  },
};

/**
 * Replaces the sample issues on the homepage with the published ones, for good.
 * Only this one mark changes. It is no field of Publication Series or of the
 * Homepage, so none of their drafts can be published with it.
 */
const showOnHomepage: Endpoint = {
  path: "/show-on-homepage",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new APIError("Please sign in.", 401, null, true);
    if (!(await initTransaction(req))) throw new Error("The database is not using transactions, so the homepage cannot be changed safely.");
    try {
      // Holds the published issues, so that the last one cannot be taken offline at the same moment.
      await claimRecords(req, { collection: "publications", where: published }, BUSY);
      const { totalDocs } = await req.payload.count({ collection: "publications", req, where: published });
      if (!totalDocs) throw new APIError("Publish at least one volume first. Otherwise the homepage would have none to show.", 409, null, true);
      const { active } = await req.payload.findGlobal({ slug: "publication-feed", depth: 0, req });
      if (!active) {
        await req.payload.updateGlobal({ slug: "publication-feed", data: { active: true }, depth: 0, req });
        await refreshWebsite(req);
      }
      await commitTransaction(req);
      return Response.json({ message: "The homepage now shows your published volumes." });
    } catch (err) {
      await killTransaction(req);
      throw isWriteConflict(err) ? new APIError(BUSY, 409, null, true) : err;
    }
  },
};

export const feedEndpoints = [getFeed, showOnHomepage];
