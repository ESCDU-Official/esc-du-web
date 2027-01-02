import type { CollectionBeforeChangeHook, Field } from "payload";
import { nobody, publicReadsPublished, signedIn } from "../cms/access";
import { assetClaimField } from "../cms/assets";
import { articleEditor } from "../cms/editor";
import { attachmentsField, calendar, characterCount, languageField, seoFields, slugField, tidy, timeField } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { manageSlug } from "../cms/slug";
import { webAddress } from "../cms/validate";
import { eventCategories } from "../content/events";
import { dhakaDay, readDates, readDeadline, type EventDates, type RegistrationDates } from "../lib/event-times";

const page = { noun: "event", section: "events", dateField: "startDate" };

type EventData = EventDates & { registration?: RegistrationDates & { type?: string | null } };
type Value = string | null | undefined;
type Context = { data: unknown };

/*
 * Dates are checked when an event is published; drafts may be unfinished.
 * What they mean for visitors is written down in lib/event-times.ts.
 */

const day = (value: Value) => {
  const text = dhakaDay(value);
  const year = Number(text?.slice(0, 4));
  return !value || (year >= 1973 && year <= 2100) || "Check the year of this date";
};

const time = (name: string, label: string, check: (minutes: number, event: EventData) => string | true, description: string) =>
  timeField(name, { label, description, check: (minutes, data) => check(minutes, data as EventData) });

const content: Field[] = [
  { name: "title", type: "text", required: true, maxLength: 160, hooks: { beforeValidate: [tidy] } },
  {
    type: "row",
    fields: [
      {
        name: "category",
        type: "select",
        required: true,
        options: Object.entries(eventCategories).map(([value, label]) => ({ label, value })),
        admin: { width: "50%", description: "Dialogues, debates and study circles are Discussions." },
      },
      languageField,
    ],
  },
  {
    name: "summary",
    type: "textarea",
    required: true,
    maxLength: 300,
    admin: {
      description: "One or two sentences, shown in lists, on the homepage and under the title.",
      components: characterCount("summary", 140),
    },
  },
  {
    name: "featuredImage",
    type: "upload",
    relationTo: "media",
    admin: { description: "Optional. Wide images work best. Without one, lists show a plain ESCDU pattern." },
  },
  {
    name: "body",
    label: "Full description",
    type: "richText",
    editor: articleEditor,
    admin: { description: "Optional. Programme and speakers before the event, or a write-up with photographs afterwards." },
  },
  attachmentsField,
];

const dateAndVenue: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "startDate",
        type: "date",
        required: true,
        validate: (value: unknown) => (value ? day(value as string) : "Choose the day the event starts"),
        admin: { width: "50%", date: calendar },
      },
      {
        name: "endDate",
        type: "date",
        validate: (value: unknown, { data }: Context) => {
          const dates = readDates({ ...(data as EventData), endDate: value as string });
          if (value && dates && dates.lastDay < dates.firstDay) return "The event cannot end before the day it starts";
          return day(value as string);
        },
        admin: { width: "50%", date: calendar, description: "Only for events of more than one day, or that run past midnight." },
      },
    ],
  },
  {
    name: "timeToBeAnnounced",
    label: "Time to be announced",
    type: "checkbox",
    defaultValue: false,
    admin: { description: "Says so on the website. Any times entered below are kept, but not used while this is on." },
  },
  {
    type: "row",
    admin: { condition: (data) => !data.timeToBeAnnounced },
    fields: [
      time("startTime", "Start time", () => true, "Optional, Dhaka time."),
      time(
        "endTime",
        "End time",
        (minutes, event) => {
          const dates = readDates(event);
          if (dates?.startTime === undefined) return "Add a start time as well";
          return dates.firstDay !== dates.lastDay || minutes > dates.startTime
            ? true
            : "The event cannot end before it starts. If it runs past midnight, set the end date to the next day";
        },
        "Optional. Without one, the event counts as ongoing until the end of the day.",
      ),
    ],
  },
  {
    name: "venue",
    label: "Venue or location",
    type: "text",
    maxLength: 120,
    hooks: { beforeValidate: [tidy] },
    admin: { description: "Optional. Leave empty until it is known.", placeholder: "Room 301, Department of Economics" },
  },
  {
    name: "onlineLink",
    label: "Online event link",
    type: "text",
    hooks: { beforeValidate: [tidy] },
    validate: (value: Value) => webAddress(value),
    admin: { description: "Optional. Anyone can open it from the event’s page until the event ends.", placeholder: "https://" },
  },
];

const withLink = { condition: (_: unknown, siblings: { type?: string }) => siblings?.type === "link" };

const registration: Field = {
  name: "registration",
  label: false,
  type: "group",
  admin: { hideGutter: true },
  fields: [
    {
      name: "type",
      label: "How do people register?",
      type: "radio",
      required: true,
      defaultValue: "none",
      options: [
        { label: "No registration required", value: "none" },
        { label: "Through a link, such as a Google Form", value: "link" },
      ],
      admin: { layout: "vertical" },
    },
    {
      name: "link",
      label: "Registration link",
      type: "text",
      hooks: { beforeValidate: [tidy] },
      validate: (value: Value) => (value ? webAddress(value) : "Add the registration link, or choose “No registration required”"),
      admin: { ...withLink, placeholder: "https://forms.gle/…" },
    },
    {
      type: "row",
      admin: withLink,
      fields: [
        {
          name: "deadline",
          label: "Registration deadline",
          type: "date",
          validate: (value: unknown, { data }: Context) => {
            const deadline = dhakaDay(value as string);
            const dates = readDates(data as EventData);
            if (deadline && dates && deadline > dates.lastDay) return "Registration cannot close after the event has ended";
            return day(value as string);
          },
          admin: {
            width: "50%",
            date: calendar,
            description: "Optional. Without one, registration closes when the event starts.",
          },
        },
        time(
          "deadlineTime",
          "Closing time",
          (_, event) => {
            const closes = readDeadline(event.registration ?? {});
            const dates = readDates(event);
            if (!event.registration?.deadline) return "Choose the deadline’s date as well";
            return !closes || !dates || closes <= dates.ends || "Registration cannot close after the event has ended";
          },
          "Optional, Dhaka time. Without one, registration is open until the end of that day.",
        ),
      ],
    },
  ],
};

/** The exact start and end, so that the database can sort and filter events by them. */
const rememberTimes: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const dates = readDates({ ...originalDoc, ...data });
  const iso = (time?: number) => (time === undefined ? null : new Date(time).toISOString());
  return { ...data, startsAt: iso(dates?.starts), endsAt: iso(dates?.ends) };
};
const worked = (name: string): Field => ({
  name,
  type: "date",
  index: true,
  access: { create: nobody, update: nobody },
  admin: { hidden: true },
});

export const Events = publishable({
  slug: "events",
  labels: { singular: "Event", plural: "Events" },
  admin: {
    group: "News and events",
    description: "Upcoming events, and write-ups of past ones. All dates and times are Dhaka time.",
    useAsTitle: "title",
    defaultColumns: ["title", "_status", "startDate", "category", "updatedAt"],
    listSearchableFields: ["title", "summary", "venue", "slug"],
    preview: (doc) => (doc.id ? previewUrl("events", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  defaultSort: "-startDate",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: { beforeValidate: [manageSlug(page)], beforeChange: [rememberTimes] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Content", description: "What visitors read.", fields: content },
        {
          label: "Date & venue",
          description: "All times are Dhaka time. The website works out by itself whether the event is upcoming, ongoing or past.",
          fields: dateAndVenue,
        },
        {
          label: "Registration",
          description: "The button disappears by itself when registration closes.",
          fields: [registration],
        },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
      ],
    },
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
              section: "events",
              needs: [
                { path: "title", name: "title" },
                { path: "category", name: "category" },
                { path: "summary", name: "summary" },
                { path: "startDate", name: "start date" },
                { path: "registration.link", name: "registration link", when: { path: "registration.type", equals: "link" } },
              ],
            },
          },
        },
      },
    },
    { name: "summit", type: "ui", admin: { position: "sidebar", components: { Field: "/admin/fields/event-summit#EventSummit" }, disableListColumn: true } },
    // Held while a Summit takes this event as its own. See cms/summit-rules.ts.
    assetClaimField,
    worked("startsAt"),
    worked("endsAt"),
    slugField(page),
  ],
});
