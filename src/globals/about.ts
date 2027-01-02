import type { ArrayField, Field, TextareaField } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { calendar, characterCount, line, paragraph, paragraphs, portraitFraming, rowLabel, seoFields } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { keepContactDetailsOut } from "../cms/public-text";
import { publishableGlobal } from "../cms/publishing";
import { notInTheFuture, webAddress } from "../cms/validate";
import { pageIntros } from "../content/site";

const counted = <T extends TextareaField>(field: T, ideal = field.maxLength!): T => ({
  ...field,
  admin: { ...field.admin, components: characterCount(field.name, ideal) },
});

/** A photograph with an optional caption beneath it. */
const photograph = (name: string, label: string, description: string): Field[] => [
  { name, label, type: "upload", relationTo: "media", admin: { description } },
  {
    ...line(`${name}Caption`, 160, { label: "Caption" }),
    admin: { description: "Optional. Up to 160 characters.", condition: (data) => Boolean(data?.[name]) },
  } as Field,
];

const list = (field: Omit<ArrayField, "type"> & { noun: string }): ArrayField => {
  const { admin, noun, ...rest } = field;
  return {
    ...rest,
    type: "array",
    labels: { singular: noun, plural: `${noun}s` },
    admin: { initCollapsed: true, ...rowLabel(noun), ...admin },
  };
};

const introduction: Field[] = [
  counted(
    paragraph("lead", 260, {
      label: "Opening introduction",
      required: true,
      description: "One or two sentences in large letters under the page title. Search engines show it too.",
    }),
  ),
  ...photograph("photo", "Opening photograph", "Optional. A wide photograph works best: it fills the width of the page and is cropped to a band."),
  counted(paragraphs("introduction", 1800, { label: "Who we are", description: "Optional. What the Center is and whom it represents. Start a new line for a new paragraph." }), 1200),
  counted(paragraphs("history", 3000, { label: "History", description: "Optional. How the Center was founded and how it grew. Shown beside the year 1973. Start a new line for a new paragraph." }), 1800),
  ...photograph("historyPhoto", "History photograph", "Optional. Shown whole, in its own shape."),
];

const vision: Field[] = [
  counted(paragraph("vision", 320, { description: "Optional. One sentence, in large letters." })),
  list({
    name: "mission",
    noun: "Mission point",
    label: "Mission",
    maxRows: 6,
    admin: { description: "Optional, up to 6. Shown with numbers, in this order. Drag to reorder." },
    fields: [paragraph("text", 260, { label: "Mission point", required: true, description: "Up to 260 characters." })],
  }),
  list({
    name: "objectives",
    noun: "Objective",
    maxRows: 10,
    admin: { description: "Optional, up to 10. Only objectives that the Center has set itself. Drag to reorder." },
    fields: [
      line("title", 100, { label: "Objective", required: true, description: "Up to 100 characters." }),
      paragraph("description", 300, { description: "Optional. Up to 300 characters." }),
    ],
  }),
];

const activities: Field[] = [
  list({
    name: "activities",
    noun: "Activity",
    label: "Activities and areas of work",
    labels: { singular: "Activity", plural: "Activities" },
    maxRows: 16,
    admin: {
      description:
        "Optional, up to 16. What the Center does regularly, such as a lecture series or an annual competition. Single events belong under Highlights, or under Events. Drag to reorder.",
    },
    fields: [
      line("title", 80, { label: "Name", required: true, description: "Up to 80 characters." }),
      paragraph("description", 320, { description: "Optional. Up to 320 characters." }),
    ],
  }),
  ...photograph("activitiesPhoto", "Activities photograph", "Optional. Shown whole, in its own shape."),
];

const people: Field[] = [
  list({
    name: "people",
    noun: "Person",
    label: "Chief Patron, Moderator and others",
    labels: { singular: "Person", plural: "People" },
    maxRows: 4,
    admin: {
      components: { RowLabel: { path: "/admin/fields/committee-members#MemberTitle", clientProps: { noun: "person" } } },
      description:
        "Optional, up to 4, for people who hold an office in relation to the Center. The executive committee is under Committees. Check with each person before publishing. Drag to reorder.",
    },
    fields: [
      {
        type: "row",
        fields: [
          line("name", 100, { label: "Full name", required: true, width: "50%", description: "With the title, as the person writes it." }),
          line("position", 100, { label: "Role", required: true, width: "50%", description: "For example Chief Patron or Moderator." }),
        ],
      },
      paragraphs("biography", 1500, { description: "Optional. Up to 1,500 characters. Never add an email address or phone number: this is public." }),
      {
        name: "photo",
        label: "Portrait",
        type: "upload",
        relationTo: "media",
        admin: { description: "Optional. An upright photograph works best. Without one, a plain portrait frame is shown." },
      },
      ...portraitFraming("person"),
      {
        ...line("profile", 300, { label: "Professional profile" }),
        validate: (value: string | null | undefined) => webAddress(value),
        admin: { description: "Optional, and only with the person’s permission. For example a university page.", placeholder: "https://" },
      } as Field,
    ],
  }),
];

const highlights: Field[] = [
  list({
    name: "highlights",
    noun: "Highlight",
    label: "Historical highlights",
    maxRows: 40,
    admin: {
      description: "Optional, up to 40. The website puts them in order of year. Within a year they keep the order here. Only what the Center can confirm.",
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "year",
            type: "number",
            validate: (value: unknown) =>
              value === null || value === undefined || value === "" || (Number.isInteger(value) && Number(value) >= 1921 && Number(value) <= new Date().getFullYear() + 1)
                ? true
                : "Enter a year such as 2018",
            admin: { width: "25%", description: "Leave empty if it is not known." },
          },
          line("title", 160, { label: "What happened", required: true, width: "75%", description: "Up to 160 characters." }),
        ],
      },
      paragraph("description", 400, { description: "Optional. Up to 400 characters." }),
    ],
  }),
];

const recognition: Field[] = [
  list({
    name: "figures",
    noun: "Figure",
    label: "The Center in figures",
    maxRows: 4,
    admin: { description: "Optional, up to 4. Only numbers that the Center has checked." },
    fields: [
      {
        type: "row",
        fields: [
          line("value", 12, { label: "Number", required: true, width: "30%", description: "Such as 400+." }),
          line("label", 80, { label: "What it counts", required: true, width: "70%", description: "Such as active student members." }),
        ],
      },
    ],
  }),
  {
    name: "figuresAsOf",
    label: "Figures checked on",
    type: "date",
    validate: (value: unknown, { data }: { data: unknown }) => {
      if (!(data as { figures?: unknown[] }).figures?.length) return true;
      return value ? notInTheFuture(value) : "Say when these figures were checked. The website shows the date with them";
    },
    admin: {
      date: calendar,
      condition: (data) => Boolean(data?.figures?.length),
      description: "Shown with the figures. After a year, the dashboard asks you to check them again.",
    },
  } as Field,
  list({
    name: "credentials",
    noun: "Credential",
    label: "Credentials and recognition",
    maxRows: 12,
    admin: { description: "Optional, up to 12. Leave out numbers that will go out of date: they belong above. Drag to reorder." },
    fields: [paragraph("text", 320, { label: "Credential", required: true, description: "Up to 320 characters." })],
  }),
  list({
    name: "networks",
    noun: "Network",
    label: "Networks and alliances",
    maxRows: 8,
    admin: { description: "Optional, up to 8. Only those the Center belongs to now. Drag to reorder." },
    fields: [
      line("title", 120, { label: "Name", required: true, description: "Up to 120 characters." }),
      paragraph("description", 400, { description: "Optional. Up to 400 characters." }),
      {
        ...line("url", 300, { label: "Website" }),
        validate: (value: string | null | undefined) => webAddress(value),
        admin: { description: "Optional.", placeholder: "https://" },
      } as Field,
    ],
  }),
];

/** The About page. Only the opening introduction is required: a section without content is left out of the page. */
export const About = publishableGlobal({
  slug: "about",
  label: "About ESCDU",
  typescript: { interface: "About" },
  admin: {
    group: "Organisation",
    description:
      "The page at /about. Sections left empty are not shown. The short About section of the homepage is separate: it is under Homepage, and publishing one never publishes the other.",
    preview: () => previewUrl("about"),
  },
  access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
  hooks: { beforeChange: [keepContactDetailsOut] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Introduction & history", description: "How the page opens, and where the Center comes from.", fields: introduction },
        { label: "Vision & mission", description: "In the Center’s own official words.", fields: vision },
        { label: "Activities", description: "The Center’s regular work.", fields: activities },
        { label: "People", description: "Institutional leadership and patronage.", fields: people },
        { label: "Highlights", description: "A timeline of significant moments.", fields: highlights },
        { label: "Recognition", description: "Figures, credentials and networks.", fields: recognition },
        {
          label: "Search & sharing",
          description: "How this page looks in Google and on social media.",
          fields: [
            seoFields({
              noun: "page",
              section: "About",
              single: { title: pageIntros.about.title, summary: { field: "lead", label: "opening introduction" }, image: "opening photograph" },
            }),
          ],
        },
      ],
    },
  ],
});
