import type { GlobalConfig } from "payload";
import { nobody, signedIn } from "../cms/access";

/**
 * Which committee is in office: a single reference, so there can never be two.
 *
 * It is not a field of the committees, so nothing done to a committee (editing,
 * publishing, restoring an old version) can change it. Only the button in the
 * committee's editor does, through `makeCurrent` in cms/current-committee.ts.
 * Until it is set, the homepage shows its sample members.
 */
export const CurrentCommittee: GlobalConfig = {
  slug: "current-committee",
  label: "Current committee",
  admin: { hidden: true },
  access: {
    read: (args) => args.req.payloadAPI === "local" || signedIn(args),
    update: () => false,
  },
  fields: [
    { name: "committee", type: "relationship", relationTo: "committees", required: true, access: { update: nobody } },
  ],
};
