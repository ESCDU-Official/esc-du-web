import type { CollectionBeforeChangeHook, CollectionBeforeValidateHook, Field } from "payload";
import { array as arrayRule } from "payload/shared";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { calendar, characterCount, languageField, seoFields, slugField, tidy } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { manageSlug } from "../cms/slug";
import { ALBUM_LIMIT, albumYear } from "../content/albums";
import type { Album } from "../payload-types";

const page = { noun: "album", section: "gallery", dateField: "date" };

const idOf = (value: unknown) => (value && typeof value === "object" && "id" in value ? value.id : value) as string | null | undefined;

/** The year follows the date, so that the two never disagree. */
const yearFromDate: CollectionBeforeValidateHook = ({ data, originalDoc }) =>
  data && { ...data, year: albumYear({ ...originalDoc, ...data }) ?? null };

/**
 * What lists need, kept beside the photographs so that no list has to read them
 * all: how many there are, and which one is in front. The chosen cover counts
 * only while it is still in the album; otherwise the first photograph is used.
 */
const rememberFront: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const album = { ...originalDoc, ...data } as Partial<Album>;
  const ids = (album.photos ?? []).flatMap(({ image }) => idOf(image) ?? []);
  const chosen = idOf(album.cover);
  const cover = chosen && ids.includes(chosen) ? chosen : null;
  return { ...data, cover, front: cover ?? ids[0] ?? null, photoCount: ids.length };
};

const onlyOnce = (rows: { image?: unknown }[] | null | undefined) => {
  const ids = (rows ?? []).map(({ image }) => idOf(image));
  const again = ids.findIndex((id, i) => id && ids.indexOf(id) !== i);
  return again < 0 || `Photographs ${ids.indexOf(ids[again]) + 1} and ${again + 1} are the same. Remove one of them`;
};

const details: Field[] = [
  { name: "title", type: "text", required: true, maxLength: 120, hooks: { beforeValidate: [tidy] } },
  {
    type: "row",
    fields: [
      {
        name: "date",
        type: "date",
        validate: (value: unknown) => {
          const year = albumYear({ date: value as string });
          return !value || (Boolean(year) && year! >= 1973 && year! <= 2100) || "Check the year of this date";
        },
        admin: { width: "50%", date: calendar, description: "Leave empty if the exact day is not known, and give the year instead." },
      },
      {
        name: "year",
        type: "number",
        index: true,
        validate: (value: unknown) =>
          value === null || value === undefined
            ? "Enter the date, or at least the year"
            : (Number.isInteger(value) && Number(value) >= 1973 && Number(value) <= 2100) || "Enter a year such as 2019",
        admin: { width: "50%", condition: (data) => !data.date, description: "Never guess. It is shown to visitors." },
      },
    ],
  },
  {
    name: "summary",
    label: "Short description",
    type: "textarea",
    maxLength: 400,
    admin: { description: "Optional. Shown above the photographs.", components: characterCount("summary", 160) },
  },
  {
    type: "row",
    fields: [
      languageField,
      {
        name: "event",
        label: "Related event",
        type: "relationship",
        relationTo: "events",
        index: true,
        admin: {
          width: "50%",
          allowCreate: false,
          description: "Optional. The two pages link to each other while both are published. Publishing one never publishes the other.",
        },
      },
    ],
  },
];

const photographs: Field[] = [
  {
    name: "photos",
    label: "Photographs",
    labels: { singular: "Photograph", plural: "Photographs" },
    type: "array",
    required: true,
    minRows: 1,
    maxRows: ALBUM_LIMIT,
    validate: (value, options) => {
      const known = arrayRule(value as never, options as never);
      return known === true ? onlyOnce(value as never) : known;
    },
    admin: { components: { Field: "/admin/fields/album-photos#AlbumPhotos" } },
    fields: [
      { name: "image", label: "Photograph", type: "upload", relationTo: "media", required: true },
      // Belongs to this album. The same photograph can have another caption elsewhere.
      { name: "caption", type: "text", maxLength: 200, hooks: { beforeValidate: [tidy] } },
    ],
  },
  // Set with "Use as cover" on a photograph. Empty means the first one.
  { name: "cover", type: "upload", relationTo: "media", admin: { hidden: true } },
];

/** Set by `rememberFront` and by nothing else. */
const frontFields: Field[] = [
  { name: "front", type: "upload", relationTo: "media" },
  { name: "photoCount", type: "number" },
].map((field) => ({ ...field, access: { create: nobody, update: nobody }, admin: { hidden: true } }) as Field);

export const Albums = publishable({
  slug: "albums",
  labels: { singular: "Photo Album", plural: "Photo Albums" },
  admin: {
    group: "Media library",
    description: "Albums on the Gallery page. The photographs stay in the media library, so other pages can use them too.",
    useAsTitle: "title",
    defaultColumns: ["title", "_status", "coverPreview", "size", "updatedAt"],
    listSearchableFields: ["title", "summary", "slug"],
    preview: (doc) => (doc.id ? previewUrl("albums", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultSort: ["-year", "-date"],
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: { beforeValidate: [yearFromDate, manageSlug(page)], beforeChange: [rememberFront] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Album", description: "What the album shows, and when.", fields: details },
        { label: "Photographs", description: "In the order visitors see them.", fields: photographs },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
      ],
    },
    { name: "coverPreview", label: "Cover", type: "ui", admin: { components: { Cell: "/admin/fields/cover-cell#AlbumCoverCell", Field: "/admin/fields/nothing#Nothing" } } },
    { name: "size", label: "Photographs", type: "ui", admin: { components: { Cell: "/admin/fields/cover-cell#AlbumSizeCell", Field: "/admin/fields/nothing#Nothing" } } },
    {
      name: "check",
      type: "ui",
      admin: {
        position: "sidebar",
        disableListColumn: true,
        components: {
          Field: {
            path: "/admin/fields/publish-check#PublishCheck",
            clientProps: {
              section: "gallery",
              needs: [
                { path: "title", name: "title" },
                { path: "year", or: "date", name: "date or year" },
                { path: "photos", name: "photographs" },
              ],
            },
          },
        },
      },
    },
    slugField(page),
    ...frontFields,
  ],
});
