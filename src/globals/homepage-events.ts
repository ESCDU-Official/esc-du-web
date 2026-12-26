import { publicReadsPublished, signedIn } from "../cms/access";
import { previewUrl } from "../cms/preview-url";
import { publishableGlobal } from "../cms/publishing";

/**
 * Whether the homepage shows the published events or its built-in samples.
 *
 * This is apart from the Homepage because publishing the Homepage publishes all
 * of its sections: switching on the events must not take an unfinished section
 * with it. Once published it stays on, so the samples can never return.
 */
export const HomepageEvents = publishableGlobal({
  slug: "homepage-events",
  label: "Homepage Events",
  admin: {
    group: "Website",
    description:
      "Replaces the sample events on the homepage with your published ones. This publishes nothing else: not your other homepage drafts, and not your draft events.",
    preview: () => previewUrl("homepage-events"),
    components: { elements: { UnpublishButton: "/admin/fields/nothing#Nothing" } },
  },
  access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
  fields: [
    {
      name: "enabled",
      label: "Show published events on the homepage",
      type: "checkbox",
      defaultValue: false,
      validate: async (value: unknown, { req }) => {
        const live = await req.payload.findGlobal({ slug: "homepage-events", depth: 0, req });
        if (live._status === "published") {
          return Boolean(value) || "The homepage already shows your published events, so this cannot be switched off.";
        }
        if (!value) return "Switch this on before publishing.";
        const { totalDocs } = await req.payload.count({ collection: "events", req, where: { _status: { equals: "published" } } });
        return totalDocs > 0 || "Publish at least one event first. Otherwise the homepage would have none to show.";
      },
      admin: {
        description:
          "Up to eight: ongoing and upcoming events first, then the most recent past ones. New events appear, and old ones move on, by themselves. Once published, this stays on.",
      },
    },
  ],
});
