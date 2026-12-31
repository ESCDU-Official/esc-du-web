import type { Field, Tab, TextareaField, TextField } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { characterCount, line, paragraph, paragraphs } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { keepContactDetailsOut } from "../cms/public-text";
import { publishableGlobal } from "../cms/publishing";
import { resourceSections, type ResourceSection } from "../content/resources";
import { pageIntros } from "../content/site";

/** The field names are those of the sections. Each starts with the text that the page has today. */
const tab = (section: ResourceSection, today: string, extra: Field[] = []): Tab => {
  const { label, path } = resourceSections[section];
  return {
    label,
    description: `The top of ${path}. Its entries are under Resources.`,
    fields: [
      {
        name: section,
        type: "group",
        label: false,
        admin: { hideGutter: true },
        fields: [
          {
            ...paragraph("introduction", 300, { label: "Opening introduction", required: true, defaultValue: today }),
            admin: { description: "One or two sentences: what visitors find here. Search engines show it as well.", components: characterCount(`${section}.introduction`, 160) },
          } as TextareaField,
          {
            ...paragraphs("about", 2000, { label: "More about this page" }),
            admin: { description: "Optional. For example how to suggest something, or how to cite it.", components: characterCount(`${section}.about`, 700) },
          } as TextareaField,
          ...extra,
        ],
      },
    ],
  };
};

/** What the three pages say about themselves. They work without it, so it can be unpublished again. */
export const ResourcePages = publishableGlobal(
  {
    slug: "resource-pages",
    label: "Resource Pages",
    typescript: { interface: "ResourcePages" },
    admin: {
      group: "Content",
      description: "The introductions of Study Resources, Research and Digital Library. All three are published together.",
      preview: () => previewUrl("resource-pages"),
    },
    access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
    hooks: { beforeChange: [keepContactDetailsOut] },
    fields: [
      { name: "together", type: "ui", admin: { components: { Field: "/admin/fields/resource-fields#PagesTogether" } } },
      {
        type: "tabs",
        tabs: [
          tab("study", pageIntros.resources.description),
          tab("research", pageIntros.research.description, [
            {
              ...paragraphs("portal", 600, { label: "About the ESC Research Portal" }),
              admin: { description: "Optional. Introduces the portal next to its link. The portal itself is another website and is not changed from here.", components: characterCount("research.portal", 300) },
            } as TextareaField,
          ]),
          tab("library", pageIntros.digitalLibrary.description, [
            { ...paragraph("quotation", 300, { label: "Quotation" }), admin: { description: "Optional. Check the exact wording in the source. Without quotation marks." } } as TextareaField,
            {
              ...line("quotationBy", 160, { label: "Who said it" }),
              admin: { condition: (_, siblings) => Boolean(siblings?.quotation || siblings?.quotationBy), description: "The author, and the translator if it is a translation." },
              validate: (value: string | null | undefined, { siblingData }: { siblingData: { quotation?: string | null } }) =>
                (value?.length ?? 0) > 160 ? "Up to 160 characters" : Boolean(value?.trim()) || !siblingData.quotation?.trim() || "Say who said it",
            } as TextField,
          ]),
        ],
      },
    ],
  },
  { exactRestore: true, withdrawable: true },
);
