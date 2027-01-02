import type { Field } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { articleEditor } from "../cms/editor";
import { calendar, characterCount, line, paragraph, paragraphs, seoFields } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { keepContactDetailsOut } from "../cms/public-text";
import { publishableGlobal } from "../cms/publishing";
import { notInTheFuture, webAddress } from "../cms/validate";
import { pageIntros } from "../content/site";

const pledge: Field[] = [
  {
    ...paragraph("introduction", 600, { label: "Page introduction", required: true }),
    admin: { description: "Shown under the page title. Why the Center made this pledge.", components: characterCount("introduction", 500) },
  } as Field,
  {
    ...paragraphs("pledge", 4000, { label: "Pledge text", required: true }),
    admin: {
      description: "The pledge in its original words. Start a new line for a new paragraph. If it has changed since, publish the new wording only once it is official.",
      components: characterCount("pledge", 4000),
      rows: 8,
    },
  } as Field,
  {
    name: "background",
    label: "Background and supporting information",
    type: "richText",
    editor: articleEditor,
    admin: { description: "Optional. For example what Fairwork is, or what the Center has done since." },
  },
];

const participation: Field[] = [
  {
    name: "participation",
    label: "What the page says about taking part",
    type: "radio",
    required: true,
    defaultValue: "record",
    options: [
      { label: "A pledge made in the past. Current participation is not confirmed", value: "record" },
      { label: "The Center takes part now, and has confirmed it", value: "confirmed" },
    ],
    admin: { layout: "vertical", description: "Choose the second only after checking with the Center and with Fairwork." },
  },
  {
    name: "confirmedOn",
    label: "Confirmed on",
    type: "date",
    validate: (value: unknown, { siblingData }: { siblingData: unknown }) => {
      if ((siblingData as { participation?: string }).participation !== "confirmed") return true;
      return value ? notInTheFuture(value) : "Say when this was confirmed. The website shows the date";
    },
    admin: {
      date: calendar,
      condition: (data) => data?.participation === "confirmed",
      description: "Shown on the page. After a year, the dashboard asks you to check again.",
    },
  } as Field,
  line("pledgedOn", 40, { label: "When the Center joined", description: "Optional, as precisely as it is known: “2022” or “March 2022”. Never a guess." }),
  {
    name: "logo",
    label: "Fairwork logo",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. Only the official logo, and only with Fairwork’s permission. It is shown whole, on white." },
  },
  {
    ...line("link", 300, { label: "Official Fairwork page" }),
    validate: (value: string | null | undefined) => webAddress(value),
    admin: { description: "Optional. Opens in a new tab.", placeholder: "https://" },
  } as Field,
];

/** The page can be withdrawn, unlike the other globals: a pledge may lapse. */
export const FairworkPledge = publishableGlobal(
  {
    slug: "fairwork-pledge",
    label: "Fairwork Pledge",
    typescript: { interface: "FairworkPledge" },
    admin: {
      group: "Organisation",
      description: "The page at /fairwork-pledge. If the pledge no longer holds, unpublish it: the page then says only that it is under development.",
      preview: () => previewUrl("fairwork-pledge"),
    },
    access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
    hooks: { beforeChange: [keepContactDetailsOut] },
    fields: [
      {
        type: "tabs",
        tabs: [
          { label: "Pledge", description: "What the Center pledged.", fields: pledge },
          { label: "Participation & Fairwork", description: "What is true today, and the link to Fairwork.", fields: participation },
          {
            label: "Search & sharing",
            description: "How this page looks in Google and on social media.",
            fields: [
              seoFields({
                noun: "page",
                section: "Fairwork Pledge",
                single: { title: pageIntros.fairworkPledge.title, summary: { field: "introduction", label: "page introduction" }, image: "website’s default sharing image" },
              }),
            ],
          },
        ],
      },
    ],
  },
  { withdrawable: true },
);
