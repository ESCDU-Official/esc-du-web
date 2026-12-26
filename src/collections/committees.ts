import type { Access, CollectionBeforeValidateHook, Field } from "payload";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { assetClaimField } from "../cms/assets";
import { committeeEndpoints, guardCommittee, keepCurrentRecord, settleSavedCommittee } from "../cms/current-committee";
import { characterCount, tidy } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { webAddress } from "../cms/validate";
import { termLabel, type Term } from "../lib/committee";

/** Named after its years, unless another name was typed. */
const nameAfterTerm: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
  if (!data) return data;
  const label = termLabel({ ...originalDoc, ...data });
  const typed = data.title === undefined ? originalDoc?.title : data.title;
  const automatic = !typed?.trim() || (originalDoc && typed === termLabel(originalDoc));
  return label && automatic ? { ...data, title: label } : data;
};

/** Visitors get only what the website shows, so a committee waiting to take office stays out of every public answer. */
const publicReadsShown: Access = async (args) => {
  const published = await publicReadsPublished(args);
  return typeof published === "boolean" ? published : { and: [published, { shown: { equals: true } }] };
};

/** Set by cms/current-committee.ts and by nothing else. */
const placeFields: Field[] = [
  { name: "shown", type: "checkbox", index: true },
  // The last part of the address in the Hall of Fame, such as "2020-22".
  { name: "slug", type: "text", unique: true, index: true },
  // True from its first day in the Hall of Fame: the address then never changes again.
  { name: "slugFixed", type: "checkbox" },
].map((field) => ({ ...field, access: { create: nobody, update: nobody }, admin: { hidden: true } }) as Field);

const year = (name: "endYear" | "startYear", description: string): Field => ({
  name,
  type: "number",
  required: true,
  index: true,
  validate: (value: unknown, { data }: { data: unknown }) => {
    if (value === null || value === undefined || value === "") return "Enter the year";
    if (!Number.isInteger(value) || Number(value) < 1973 || Number(value) > 2100) return "Enter a year such as 2025";
    const { startYear } = data as Term;
    return name === "startYear" || !startYear || Number(value) >= startYear || "The term cannot end before it starts";
  },
  admin: { width: "50%", description },
});

const session: Field[] = [
  {
    type: "row",
    fields: [
      year("startYear", "2025 for the 2025–26 committee."),
      year("endYear", "2026 for the 2025–26 committee. Longer terms such as 2020–22 are fine."),
    ],
  },
  {
    name: "title",
    label: "Session title",
    type: "text",
    maxLength: 60,
    hooks: { beforeValidate: [tidy] },
    admin: { description: "Leave empty to use the years, such as “2025–26”." },
  },
  {
    name: "introduction",
    type: "textarea",
    maxLength: 600,
    hooks: { beforeValidate: [tidy] },
    admin: { description: "Optional. Shown above the members.", components: characterCount("introduction", 400) },
  },
  {
    name: "photo",
    label: "Committee photograph",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. The whole committee together. It is shown uncropped." },
  },
];

/** Set with the framing tool above. See lib/portrait.ts for the meaning. */
const framing = (name: "frameX" | "frameY", label: string): Field => ({ name, label, type: "number", min: 0, max: 100, admin: { hidden: true } });

const members: Field[] = [
  { name: "memberCount", type: "ui", admin: { components: { Field: "/admin/fields/committee-members#MemberCount" } } },
  {
    name: "members",
    type: "array",
    label: "Members",
    labels: { singular: "Member", plural: "Members" },
    required: true,
    minRows: 1,
    maxRows: 80,
    admin: {
      initCollapsed: true,
      components: { RowLabel: "/admin/fields/committee-members#MemberTitle" },
      description:
        "Shown in this order. Drag a member by the handle on the left to move them. The first eight of the current committee appear on the homepage.",
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "name",
            label: "Full name",
            type: "text",
            required: true,
            maxLength: 100,
            hooks: { beforeValidate: [tidy] },
            admin: { width: "50%", description: "In English or Bangla." },
          },
          {
            name: "position",
            type: "text",
            maxLength: 100,
            hooks: { beforeValidate: [tidy] },
            admin: { width: "50%", description: "Any title. Leave empty only if it is not known.", placeholder: "General Secretary" },
          },
        ],
      },
      {
        name: "photo",
        label: "Portrait",
        type: "upload",
        relationTo: "media",
        admin: { description: "Optional. An upright photograph works best. Without one, a plain portrait frame is shown." },
      },
      { name: "framing", type: "ui", admin: { components: { Field: "/admin/fields/portrait-framing#PortraitFraming" } } },
      framing("frameX", "Portrait framing, left to right (%)"),
      framing("frameY", "Portrait framing, top to bottom (%)"),
      {
        type: "row",
        fields: [
          {
            name: "detail",
            label: "Department or academic session",
            type: "text",
            maxLength: 80,
            hooks: { beforeValidate: [tidy] },
            admin: { width: "50%", description: "Optional. Never add an ID, email address or phone number: this is public." },
          },
          {
            name: "profile",
            label: "LinkedIn or professional profile",
            type: "text",
            hooks: { beforeValidate: [tidy] },
            validate: (value: string | null | undefined) => webAddress(value),
            admin: { width: "50%", description: "Optional, and only with the member’s permission.", placeholder: "https://" },
          },
        ],
      },
    ],
  },
];

export const Committees = publishable({
  slug: "committees",
  labels: { singular: "Committee", plural: "Committees" },
  admin: {
    group: "Content",
    description: "One entry for each executive committee. Earlier ones form the Hall of Fame.",
    useAsTitle: "title",
    defaultColumns: ["title", "standing", "_status", "startYear", "updatedAt"],
    listSearchableFields: ["title", "members.name"],
    preview: (doc) => (doc.id ? previewUrl("committees", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsShown,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultSort: "-startYear",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  endpoints: committeeEndpoints,
  hooks: {
    beforeValidate: [nameAfterTerm],
    beforeChange: [guardCommittee],
    afterChange: [settleSavedCommittee],
    beforeDelete: [keepCurrentRecord],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Session", description: "The years, and what introduces the committee.", fields: session },
        { label: "Members", description: "Everyone in this committee. Changes here never affect other sessions.", fields: members },
      ],
    },
    {
      name: "standing",
      label: "Place on the website",
      type: "ui",
      admin: {
        position: "sidebar",
        components: {
          Cell: "/admin/fields/committee-standing-cell#CommitteeStandingCell",
          Field: "/admin/fields/committee-standing#CommitteeStanding",
        },
      },
    },
    ...placeFields,
    assetClaimField,
  ],
});
