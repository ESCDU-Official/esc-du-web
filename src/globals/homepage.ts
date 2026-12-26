import {
  ValidationError,
  type ArrayField,
  type Field,
  type FieldHook,
  type GlobalBeforeChangeHook,
  type Tab,
  type TextareaField,
  type TextField,
} from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { characterCount } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { publishableGlobal } from "../cms/publishing";
import { about, hero } from "../content/site";

/** The sections that can be edited, in page order. */
export const homepageSections = {
  hero: "Hero",
  about: "About",
  activities: "Activities",
  committee: "Committee",
  publications: "Publications",
  events: "Events",
  gallery: "Gallery",
} as const;
type SectionName = keyof typeof homepageSections;
const sectionNames = Object.keys(homepageSections) as SectionName[];

/** Only spaces count as empty, and pasted line breaks become spaces. */
const tidy: FieldHook = ({ value }) => {
  const clean = (text: unknown) => (typeof text === "string" ? text.replace(/\s+/g, " ").trim() : text);
  return Array.isArray(value) ? value.map(clean) : clean(value);
};

type Extra = { defaultValue?: string; description?: string; label?: string; required?: boolean; width?: string };
const options = (name: string, maxLength: number, { description, width, ...rest }: Extra) => ({
  name,
  maxLength,
  hooks: { beforeValidate: [tidy] },
  ...rest,
  admin: { description, width },
});
const line = (name: string, maxLength: number, extra: Extra = {}) =>
  ({ type: "text", ...options(name, maxLength, extra) }) as TextField;
const paragraph = (name: string, maxLength: number, extra: Extra = {}) =>
  ({ type: "textarea", ...options(name, maxLength, extra) }) as TextareaField;

/** Adds a character count. For fields outside lists, whose place in the form never changes. */
const counted = <T extends TextareaField>(field: T, section: SectionName): T => ({
  ...field,
  admin: { ...field.admin, components: characterCount(`${section}.${field.name}`, field.maxLength!) },
});

const introduction = (section: SectionName, description = "Optional. Shown next to the section’s title.") =>
  counted(paragraph("description", 200, { label: "Introduction", description }), section);

const rowLabel = (noun: string) => ({
  components: { RowLabel: { path: "/admin/fields/row-title#RowTitle", clientProps: { noun } } },
});

const image: Field = { name: "image", type: "upload", relationTo: "media", required: true };

/**
 * One tab per section. Until its switch is on, a section shows its built-in
 * content, and its fields here are neither shown nor checked. Images in it are
 * not published (see `custom.switch` in cms/assets.ts).
 */
const section = (name: SectionName, description: string, fields: Field[]): Tab => ({
  label: homepageSections[name],
  description,
  fields: [
    {
      name,
      type: "group",
      label: false,
      admin: { hideGutter: true },
      custom: { switch: "enabled" },
      fields: [
        {
          name: "enabled",
          label: "Use this content on the website",
          type: "checkbox",
          defaultValue: false,
          admin: {
            description:
              "While this is off, the website keeps its current built-in section. Once published, it stays on: the website then shows exactly what is entered here.",
          },
        },
        ...fields.map(
          (field) =>
            ({ ...field, admin: { ...field.admin, condition: (_, siblings) => Boolean(siblings?.enabled) } }) as Field,
        ),
      ],
    },
  ],
});

const facts: ArrayField = {
  name: "facts",
  type: "array",
  labels: { singular: "Fact", plural: "Facts" },
  maxRows: 4,
  admin: { ...rowLabel("Fact"), description: "Optional, up to 4. For example “Established” with “1973”. Drag to reorder." },
  fields: [
    {
      type: "row",
      fields: [line("label", 24, { required: true, width: "35%" }), line("value", 180, { required: true, width: "65%" })],
    },
  ],
};

const activities: ArrayField = {
  name: "items",
  label: "Activities",
  type: "array",
  labels: { singular: "Activity", plural: "Activities" },
  required: true,
  minRows: 4,
  maxRows: 4,
  admin: { ...rowLabel("Activity"), description: "Exactly 4, because each one has its own layout. Drag to reorder." },
  fields: [
    line("title", 30, { required: true, description: "Up to 30 characters." }),
    paragraph("description", 180, { required: true, description: "Up to 180 characters." }),
    {
      ...line("tags", 24, { required: true, description: "1 to 3 short labels. Press Enter after each one." }),
      hasMany: true,
      minRows: 1,
      maxRows: 3,
    } as Field,
    image,
  ],
};

const photos: ArrayField = {
  name: "photos",
  label: "Photographs",
  type: "array",
  labels: { singular: "Photograph", plural: "Photographs" },
  required: true,
  minRows: 6,
  maxRows: 12,
  admin: { ...rowLabel("Photograph"), description: "6 to 12 photographs, shown in this order. Drag to reorder." },
  fields: [
    image,
    {
      type: "row",
      fields: [
        line("caption", 30, { description: "Optional.", width: "65%" }),
        line("year", 9, { description: "Optional, such as 2024 or 2023–24.", width: "35%" }),
      ],
    },
  ],
};

/** A section never falls back to its built-in sample once its own content has been published. */
const keepSectionsOn: GlobalBeforeChangeHook = async ({ data, global, req }) => {
  if (data._status !== "published") return data;
  const live = await req.payload.findGlobal({ slug: "homepage", depth: 0, req });
  if (live._status !== "published") return data;
  const errors = sectionNames
    .filter((name) => live[name]?.enabled && !data[name]?.enabled)
    .map((name) => ({
      label: `${homepageSections[name]} → Use this content on the website`,
      path: `${name}.enabled`,
      message: `The ${homepageSections[name]} section is already on the website, so it cannot be switched off. Edit it, or clear its optional texts instead.`,
    }));
  if (errors.length) throw new ValidationError({ errors, global: global.slug, req }, req.t);
  return data;
};

export const Homepage = publishableGlobal({
  slug: "homepage",
  label: "Homepage",
  admin: {
    group: "Website",
    description: "The texts and photographs of the homepage, section by section. Changes go live when you publish.",
    preview: () => previewUrl("homepage"),
    // Like the site settings, the homepage cannot be unpublished.
    components: { elements: { UnpublishButton: "/admin/fields/nothing#Nothing" } },
  },
  access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
  hooks: { beforeChange: [keepSectionsOn] },
  fields: [
    {
      type: "tabs",
      tabs: [
        section("hero", "The first screen. The motto, logo and buttons are part of the design.", [
          counted(paragraph("lead", 110, { label: "Opening sentence", required: true, defaultValue: hero.lead }), "hero"),
        ]),
        section("about", "The first section under the opening screen.", [
          counted(
            paragraph("statement", 180, {
              label: "Large statement",
              required: true,
              defaultValue: about.statement,
              description: "Lights up word by word as visitors scroll.",
            }),
            "about",
          ),
          line("heading", 80, { required: true, defaultValue: about.heading, description: "Up to 80 characters." }),
          counted(paragraph("paragraph", 400, { description: "Optional. What the Center does and who it serves." }), "about"),
          facts,
        ]),
        section("activities", "The section that moves sideways on large screens.", [introduction("activities"), activities]),
        section("committee", "Only the introduction can be edited for now. The members are still samples.", [
          introduction("committee"),
        ]),
        section("publications", "Only these texts can be edited for now. The issues and articles are still samples.", [
          introduction("publications"),
          counted(paragraph("cetpar", 300, { label: "About Ceteris Paribus", description: "Optional." }), "publications"),
          counted(paragraph("bsded", 300, { label: "About BSDED", description: "Optional." }), "publications"),
        ]),
        section("events", "Only the introduction can be edited for now. The events are still samples.", [introduction("events")]),
        section("gallery", "The photographs near the end of the homepage, chosen from the media library.", [
          introduction("gallery"),
          photos,
        ]),
      ],
    },
  ],
});
