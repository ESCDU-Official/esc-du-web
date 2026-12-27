import type { Field, GlobalConfig, Tab } from "payload";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { characterCount, tidy } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { feedEndpoints } from "../cms/publication-feed";
import { publishableGlobal } from "../cms/publishing";
import { publicationSeries, type SeriesKey } from "../content/publications";

/** An ISSN ends in a check digit, which catches most typing mistakes. */
const issn = (value: string | null | undefined) => {
  if (!value) return true;
  if (!/^\d{4}-\d{3}[\dX]$/.test(value)) return "Enter an ISSN such as 2709-0574";
  const digits = [...value.replace("-", "")].map((digit) => (digit === "X" ? 10 : Number(digit)));
  return digits.reduce((sum, digit, i) => sum + digit * (8 - i), 0) % 11 === 0 || "This is not a valid ISSN. Please check the digits";
};

/** `earlier` is the name of the same text in the Homepage editor, where it used to be. */
const series = (key: SeriesKey, name: "bsded" | "ceterisParibus", earlier: "bsded" | "cetpar"): Tab => {
  const { kind, short } = publicationSeries[key];
  const description: Field = {
    name: "description",
    label: "Short description",
    type: "textarea",
    maxLength: 300,
    hooks: { beforeValidate: [tidy] },
    // The editor starts with what was already written, also when that is still a draft. Never for visitors.
    defaultValue: async ({ req, user }: { req: { payload: import("payload").Payload }; user?: unknown }) => {
      if (!user) return undefined;
      const homepage = await req.payload.findGlobal({ slug: "homepage", depth: 0, draft: true });
      return homepage.publications?.[earlier] || undefined;
    },
    admin: {
      description: "What it is and who writes it. Shown on the homepage and on its own pages.",
      components: characterCount(`${name}.description`, 300),
    },
  };
  return {
    label: short,
    description: `${kind}. Its name and colours are part of the design.`,
    fields: [
      {
        name,
        type: "group",
        label: false,
        admin: { hideGutter: true },
        fields: [
          description,
          {
            name: "about",
            label: "More about it",
            type: "textarea",
            maxLength: 1200,
            admin: {
              description: "Optional, only on its own page. For example how articles are chosen, or how to submit one.",
              components: characterCount(`${name}.about`, 700),
            },
          },
          {
            name: "issn",
            label: "ISSN",
            type: "text",
            hooks: { beforeValidate: [tidy] },
            validate: (value: string | null | undefined) => issn(value),
            admin: { description: "Optional. Only the number printed in the publication.", placeholder: "2709-0574" },
          },
        ],
      },
    ],
  };
};

/** The one place for what is said about each series. Every page that describes them reads it from here. */
export const PublicationSeries = publishableGlobal({
  slug: "publication-series",
  label: "Publication Series",
  typescript: { interface: "PublicationSeries" },
  admin: {
    group: "Content",
    description: "What the website says about Ceteris Paribus and BSDED themselves. The volumes are under Publications.",
    preview: () => previewUrl("publication-series"),
    components: { elements: { UnpublishButton: "/admin/fields/nothing#Nothing" } },
  },
  access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
  endpoints: feedEndpoints,
  fields: [
    { type: "tabs", tabs: [series("ceteris-paribus", "ceterisParibus", "cetpar"), series("bsded", "bsded", "bsded")] },
    { name: "homepage", type: "ui", admin: { position: "sidebar", components: { Field: "/admin/fields/publication-feed#PublicationFeedPanel" } } },
  ],
});

/**
 * Whether the homepage shows the published issues or its built-in samples.
 * Only the button in Publication Series sets it, and nothing unsets it, so the
 * samples can never return. Before launch it can go together with the samples.
 */
export const PublicationFeed: GlobalConfig = {
  slug: "publication-feed",
  label: "Publications on the homepage",
  admin: { hidden: true },
  access: {
    read: (args) => args.req.payloadAPI === "local" || signedIn(args),
    update: () => false,
  },
  fields: [{ name: "active", type: "checkbox", defaultValue: false, access: { update: nobody } }],
};
