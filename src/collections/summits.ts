import type { ArrayField, Field, RowField, TextareaField, TextField, UploadField } from "payload";
import { nobody, publicReadsPublished, signedIn, signedInField } from "../cms/access";
import { assetClaimField } from "../cms/assets";
import { articleEditor } from "../cms/editor";
import {
  calendar,
  characterCount,
  languageField,
  line,
  nameFields,
  paragraph,
  paragraphs,
  portraitFraming,
  seoFields,
  takenField,
  timeField,
  videoField,
} from "../cms/fields";
import { summits } from "../cms/issue-address";
import { previewUrl } from "../cms/preview-url";
import { publishable } from "../cms/publishing";
import { checkSummit } from "../cms/summit-rules";
import { notInTheFuture, sourceAddress, webAddress } from "../cms/validate";
import {
  awardSuggestions,
  competitionKinds,
  datesOf,
  isSummitNumber,
  isSummitYear,
  partnerSuggestions,
  sessionKinds,
  sessionRoles,
  SUMMIT_LIMITS,
  summitFormats,
  type SummitDates,
} from "../content/summits";
import { dhakaDay, parseTime, readDeadline, type RegistrationDates } from "../lib/event-times";

/*
 * One entry for each edition of the Bangladesh Economics Summit. What belongs
 * to an edition is stored inside it, so that one Publish shows all of it at once
 * and an older Summit never changes with a newer one.
 *
 * People are entered once per edition. Sessions and competitions name them by
 * the identifier of their row, never by their name or place in the list.
 */

const page = { noun: "Summit", section: "summits", image: "main photograph" };

type Value = string | null | undefined;
type Context = { data: unknown; siblingData: unknown };

const row = (...fields: Field[]): RowField => ({ type: "row", fields });
const options = (from: Record<string, string>) => Object.entries(from).map(([value, label]) => ({ label, value }));
const width = "50%";

const image = (name: string, label: string, description: string): Field => ({ name, label, type: "upload", relationTo: "media", admin: { description } });
const link = (name: string, label: string, description: string, rule: (value: Value) => string | true = webAddress): TextField =>
  ({
    ...line(name, 1000, { label }),
    validate: (value: Value) => ((value?.length ?? 0) > 1000 ? "This address is too long. Up to 1,000 characters" : rule(value)),
    admin: { description, placeholder: "https://" },
  }) as TextField;
const counted = (field: TextareaField, ideal = field.maxLength!): TextareaField => ({ ...field, admin: { ...field.admin, components: characterCount(field.name, ideal) } });
/** Shows words to choose from under an empty field. Any other text is just as good. */
const suggested = (field: TextField, words: string[] | "places"): TextField =>
  ({ ...field, admin: { ...field.admin, components: { afterInput: [{ path: "/admin/fields/summit-rows#Suggestions", clientProps: { words } }] } } }) as TextField;

const year = (value: unknown) => isSummitYear(Number(dhakaDay(value as string)?.slice(0, 4)));
const day = (name: string, label: string, description?: string, extra: { check?: (day: string, context: Context) => string | true; width?: string } = {}): Field => ({
  name,
  label,
  type: "date",
  validate: (value: unknown, context: Context) => {
    if (!value) return true;
    return year(value) ? (extra.check?.(dhakaDay(value as string)!, context) ?? true) : "Check the year of this date";
  },
  admin: { width: extra.width ?? width, date: calendar, description },
});

type ListOptions = { noun: string; many: string; label?: string; title: string; description: string; maxRows: number };
/** A list whose rows start closed and are named after what is in them. */
const list = (name: string, { description, label, many, maxRows, noun, title }: ListOptions, fields: Field[]): ArrayField => ({
  name,
  label: label ?? many,
  type: "array",
  labels: { singular: noun, plural: many },
  maxRows,
  admin: { description, initCollapsed: true, components: { RowLabel: `/admin/fields/summit-rows#${title}` } },
  fields,
});
/** Inside a row of a long list. Drawn only while the row is open, because every list on the page slows down typing. */
const inRow = <T extends ArrayField | UploadField>(field: T): T => ({
  ...field,
  admin: { ...field.admin, components: { ...field.admin?.components, Field: `/admin/fields/open-row#${field.type === "array" ? "ListInRow" : "FilesInRow"}` } },
});
const filesInRow = (description: string): Field =>
  inRow({ name: "documents", label: "PDFs", type: "upload", relationTo: "documents", hasMany: true, maxRows: 10, admin: { description } });
/** People of a session or a competition, chosen from the people of this Summit. */
const chosenPeople = (name: string, label: string, description: string, withRoles: boolean): ArrayField => ({
  name,
  label,
  type: "array",
  labels: { singular: "Person", plural: "People" },
  maxRows: 30,
  admin: { components: { Field: { path: "/admin/fields/summit-people#ChosenPeople", clientProps: { description, label, withRoles } } } },
  fields: [
    // The identifier of a row in "people". Checked by cms/summit-rules.ts.
    { name: "person", type: "text", required: true, maxLength: 24 },
    ...(withRoles ? [{ name: "role", type: "select", defaultValue: "speaker", options: options(sessionRoles) } as Field] : []),
    line("detail", 120),
  ],
});
const finder = (of: "people" | "sessions"): Field => ({
  name: `${of}Finder`,
  type: "ui",
  admin: { components: { Field: { path: "/admin/fields/summit-finder#RowFinder", clientProps: { list: of } } }, disableListColumn: true },
});

/** Says which places name nobody any more, and with `copies` who was copied and not checked yet. */
const peopleNotice = (name: string, copies = false): Field => ({
  name,
  type: "ui",
  admin: { components: { Field: { path: "/admin/fields/summit-people#PeopleNotice", clientProps: { copies } } }, disableListColumn: true },
});

/** Registration closes at a deadline, or without one when the first day is over. */
const deadlineFields = (description: string): RowField =>
  row(
    day("deadline", "Registration deadline", description, {
      check: (deadline, { data }) => {
        const dates = datesOf(data as SummitDates);
        return !dates || deadline <= dates.lastDay || "Registration cannot close after the Summit has ended";
      },
    }),
    timeField("deadlineTime", {
      label: "Closing time",
      description: "Optional, Dhaka time. Without one, registration is open until the end of that day.",
      check: (_, data, own) => {
        if (!(own as RegistrationDates).deadline) return "Choose the deadline’s date as well";
        const dates = datesOf(data as SummitDates);
        const closes = readDeadline(own as RegistrationDates);
        return !dates || !closes || closes <= dates.ends || "Registration cannot close after the Summit has ended";
      },
    }),
  );

// ——— Edition ———

const edition: Field[] = [
  row(
    {
      name: "number",
      type: "number",
      required: true,
      index: true,
      validate: (value: unknown) => isSummitNumber(value) || "Enter which Summit this is, such as 5",
      admin: { width, description: "5 for the 5th Summit. It makes the title." },
    },
    {
      name: "year",
      type: "number",
      required: true,
      index: true,
      validate: (value: unknown) => isSummitYear(value) || "Enter a year such as 2024",
      admin: { width, description: "It makes the page address. If you correct it later, the old address leads to the new one." },
    },
  ),
  line("theme", 250, { description: "Optional, as announced, in English or Bangla." }),
  languageField,
  {
    ...counted(paragraph("summary", 400, { label: "Short introduction" }), 160),
    admin: { description: "One or two sentences, also shown in lists and by search engines.", components: characterCount("summary", 160) },
  } as TextareaField,
  {
    name: "introduction",
    label: "Full introduction",
    type: "richText",
    editor: articleEditor,
    admin: { description: "Optional. What this Summit was or will be about. Sessions, people and results have tabs of their own." },
  },
  image("cover", "Main photograph", "Optional. A wide photograph works best."),
  image("poster", "Poster", "Optional. Shown whole, never cropped."),
];

// ——— Dates, places and registration ———

const announced = { condition: (data: SummitDates) => !data?.datesToBeAnnounced };
const bySummit = { condition: (data: { registration?: { source?: string } }) => data?.registration?.source === "summit" };

const dates: Field[] = [
  {
    name: "state",
    label: "Does it go ahead?",
    type: "select",
    required: true,
    defaultValue: "planned",
    options: [
      { label: "Yes, or it has taken place", value: "planned" },
      { label: "Postponed", value: "postponed" },
      { label: "Cancelled", value: "cancelled" },
    ],
    admin: { width, description: "Postponed or cancelled closes every registration of this Summit at once, and hides the links to join online, also on the page of the linked event." },
  },
  {
    ...paragraphs("notice", 600, { label: "Notice to visitors" }),
    // Asked for by cms/summit-rules.ts when the Summit is postponed or cancelled.
    admin: { description: "Shown at the top of the page. Needed when the Summit is postponed or cancelled.", components: characterCount("notice", 300) },
  } as TextareaField,
  {
    name: "datesToBeAnnounced",
    label: "Dates still to be announced",
    type: "checkbox",
    defaultValue: false,
    admin: { description: "Only for a Summit to come. For an older one whose dates are not known, leave this and the dates empty: nothing is then said about them." },
  },
  {
    ...row(
      day("startDate", "First day", undefined, {
        check: (first, { data }) => {
          const last = dhakaDay((data as SummitDates).endDate);
          return !last || last >= first || "The Summit cannot end before it starts";
        },
      }),
      day("endDate", "Last day", "Enter it also when it is the same day. Leave it empty only if it is not known: the page then says “From …”.", {
        check: (_, { data }) => Boolean((data as SummitDates).startDate) || "Enter the first day as well",
      }),
    ),
    admin: announced,
  } as RowField,
  {
    ...line("dateNote", 160, { label: "Dates in words" }),
    admin: { ...announced, description: "Optional. Shown instead of the two dates, for a Summit with a gap between its days.", placeholder: "26–27 October and 1 November 2018" },
  } as TextField,
  {
    name: "format",
    type: "select",
    options: options(summitFormats),
    admin: { width, description: "Optional. Leave it empty if it is not known." },
  },
  list(
    "venues",
    { noun: "Venue", many: "Venues", title: "VenueTitle", maxRows: 10, description: "Optional. The places of the whole Summit. A session can name its own place." },
    [
      row(
        line("name", 200, { required: true, width, description: "For example an auditorium and its building." }),
        line("address", 250, { width, description: "Optional." }),
      ),
      link("mapUrl", "Map link", "Optional."),
    ],
  ),
  link("onlineLink", "Link to watch or join online", "Optional. Visitors see it until the Summit ends."),
  {
    name: "event",
    label: "Related event",
    type: "relationship",
    relationTo: "events",
    index: true,
    admin: {
      allowCreate: false,
      description: "Optional. The entry under Events that announces this Summit. Publishing one never publishes the other, and this page always shows the dates entered here.",
    },
  },
  {
    name: "registration",
    label: "Registration for the Summit",
    type: "group",
    fields: [
      {
        name: "source",
        label: "How do people register?",
        type: "radio",
        required: true,
        defaultValue: "none",
        options: [
          { label: "There is no registration", value: "none" },
          { label: "Through the related event, as entered and published there", value: "event" },
          { label: "Through the link entered here", value: "summit" },
        ],
        admin: {
          layout: "vertical",
          description: "Only this choice counts. If the event is unpublished or closed, nobody can register, even if a link was entered here earlier. Competitions have links of their own.",
        },
      },
      {
        ...link("link", "Registration link", "The button disappears by itself when registration closes."),
        validate: (value: Value) => (value?.trim() ? webAddress(value) : "Add the registration link, or choose another way to register"),
        admin: { ...bySummit, placeholder: "https://forms.gle/…" },
      } as TextField,
      { ...deadlineFields("Optional. Without one, registration closes when the first day is over."), admin: bySummit } as RowField,
    ],
  },
];

// ——— People ———

const people: Field[] = [
  { name: "copyPeople", type: "ui", admin: { components: { Field: "/admin/fields/summit-people#CopyPeople" }, disableListColumn: true } },
  peopleNotice("peopleNotice", true),
  finder("people"),
  list(
    "people",
    {
      noun: "Person",
      many: "People",
      title: "PersonTitle",
      maxRows: SUMMIT_LIMITS.people,
      description:
        "Everybody who takes part, once each, in the order of the page. What somebody does is chosen in the session. Drag to reorder: sessions keep the right people. Describe each person as they were at this Summit.",
    },
    [
      { name: "personUses", type: "ui", admin: { components: { Field: "/admin/fields/summit-people#PersonUses" } } },
      line("name", 150, { required: true, label: "Full name", description: "As printed, with the title, such as Dr or Professor." }),
      row(line("designation", 200, { width, description: "Optional." }), line("institution", 250, { width, description: "Optional." })),
      line("part", 120, { label: "Part in the Summit", description: "Optional, for somebody who is in no session, such as an adviser. Never add an email address or a phone number: all of this is public." }),
      counted(paragraphs("biography", 2000, { description: "Optional." }), 600),
      image("photo", "Portrait", "Optional. An upright photograph works best. Without one, a plain frame is shown."),
      ...portraitFraming("person"),
      link("profile", "Professional profile", "Optional, and only with the person’s permission."),
      // The Summit that this entry was copied from, until somebody has checked it. Private.
      { name: "copiedFrom", type: "text", maxLength: 100, access: { read: signedInField }, admin: { hidden: true } },
    ],
  ),
];

// ——— Programme ———

const sessions: Field[] = [
  peopleNotice("sessionsNotice"),
  finder("sessions"),
  list(
    "sessions",
    {
      noun: "Session",
      many: "Sessions",
      title: "SessionTitle",
      maxRows: SUMMIT_LIMITS.sessions,
      description: "The website sorts sessions by day and time, so their order here only matters for those without a time. Sessions at the same time are shown as parallel.",
    },
    [
      line("title", 300, { required: true, description: "As announced, in English or Bangla." }),
      row(
        { name: "kind", label: "Type", type: "select", options: options(sessionKinds), admin: { width, description: "Optional." } },
        day("day", "Day", "Optional. Leave it empty if it is not known."),
      ),
      row(
        timeField("start", {
          label: "From",
          description: "Optional, Dhaka time.",
          check: (_, __, own) => Boolean((own as { day?: Value }).day) || "Choose the day as well",
        }),
        timeField("end", {
          label: "To",
          description: "Optional.",
          check: (minutes, _, own) => {
            const start = parseTime((own as { start?: Value }).start);
            if (start === undefined) return "Add the start time as well";
            return minutes > start || "The session cannot end before it starts. If it runs past midnight, leave this empty";
          },
        }),
      ),
      row(
        suggested(line("place", 200, { label: "Place", width, description: "Optional. A room, or one of several venues." }), "places"),
        { name: "format", type: "select", options: options(summitFormats), admin: { width, description: "Only if it differs from the Summit as a whole." } },
      ),
      paragraphs("description", 3000, { description: "Optional. Also for the motion of a debate." }),
      chosenPeople("participants", "People in this session", "Chosen from the People tab. They keep their role here, whatever they do in other sessions.", true),
      link("onlineLink", "Link to join online", "Optional. Visitors see it until the Summit ends."),
      videoField("Optional. A recording of this session. It stays on YouTube, and visitors load it only when they press Play."),
      filesInRow("Optional, such as slides or a paper."),
      inRow(list("links", { noun: "Link", many: "Links", title: "NamedTitle", maxRows: 10, description: "Optional. Other pages about this session." }, [
        line("title", 200, { required: true }),
        { ...link("url", "Link", ""), required: true, validate: (value: Value) => (value?.trim() ? sourceAddress(value) : "Enter the link") } as TextField,
      ])),
    ],
  ),
];

// ——— Competitions ———

const competitions: Field[] = [
  peopleNotice("competitionsNotice"),
  list(
    "competitions",
    {
      noun: "Competition",
      many: "Competitions",
      title: "CompetitionTitle",
      maxRows: SUMMIT_LIMITS.competitions,
      description: "Only the name is needed. Add what is known: the website leaves out the rest. A round with a day and a time belongs in the Programme.",
    },
    [
      row(
        line("title", 200, { label: "Name", required: true, width }),
        { name: "kind", label: "Type", type: "select", options: options(competitionKinds), admin: { width, description: "Optional." } },
      ),
      line("topic", 300, { description: "Optional. The topic, theme or motion." }),
      paragraphs("description", 3000, { description: "Optional." }),
      paragraph("eligibility", 1000, { label: "Who can take part", description: "Optional." }),
      line("teamSize", 100, { label: "Team size", description: "Optional, in words, such as “2 or 3 students”." }),
      paragraphs("rules", 6000, { description: "Optional. A long rulebook is better as a PDF below." }),
      paragraphs("prizes", 1000, { description: "Optional." }),
      link("link", "Registration or submission link", "Optional. It disappears by itself at the deadline, and at once if the Summit is postponed or cancelled."),
      { ...deadlineFields("Optional. Without one, registration closes when the first day of the Summit is over."), admin: { condition: (_: unknown, own: { link?: string }) => Boolean(own?.link) } } as RowField,
      inRow(list("dates", { noun: "Date", many: "Dates", label: "Other dates", title: "NamedTitle", maxRows: 10, description: "Optional, such as the submission deadline or the announcement of the results." }, [
        row(line("title", 120, { label: "What", required: true, width: "40%" }), day("day", "Day", undefined, { width: "30%" }), timeField("time", { label: "Time", description: "Optional.", width: "30%" })),
      ])),
      chosenPeople("judges", "Judges", "Optional. Chosen from the People tab.", false),
      filesInRow("Optional, such as the rulebook."),
      inRow(list(
        "results",
        {
          noun: "Result",
          many: "Results",
          title: "ResultTitle",
          maxRows: 30,
          description: "Optional, in the order of the page. Only results that were announced publicly. Never add an ID, email address or phone number.",
        },
        [
          row(
            suggested(line("award", 120, { label: "Award", required: true, width, description: "In its own words." }), awardSuggestions),
            line("team", 150, { label: "Team", width, description: "Leave it empty for one person." }),
          ),
          row(
            paragraph("names", 600, { label: "Names", width, description: "The winner or the members of the team. Put a comma between two names." }),
            line("institution", 250, { width, description: "Optional." }),
          ),
          line("entry", 300, { label: "Title of the work", description: "Optional." }),
          line("note", 300, { description: "Optional." }),
        ],
      )),
    ],
  ),
];

// ——— Partners ———

const partners: Field[] = [
  list(
    "partners",
    {
      noun: "Partner",
      many: "Partners",
      label: "Partners and sponsors",
      title: "PartnerTitle",
      maxRows: SUMMIT_LIMITS.partners,
      description: "Optional, in the order of the page. Partners with the same heading are shown together. They are always shown as partners of this Summit, never as present ones.",
    },
    [
      row(
        line("name", 150, { required: true, width }),
        suggested(line("heading", 100, { label: "Heading", width, description: "Optional, in its own words." }), partnerSuggestions),
      ),
      image("logo", "Logo", "Optional. Without one, the name is shown."),
      link("url", "Website", "Optional."),
    ],
  ),
];

// ——— Media and documents ———

const media: Field[] = [
  {
    name: "photographs",
    label: "Photographs and graphics",
    type: "upload",
    relationTo: "media",
    hasMany: true,
    maxRows: SUMMIT_LIMITS.files,
    admin: { description: "Optional, such as posters and schedules. Photographs of the days themselves are better in a photo album, which is linked under Related content." },
  },
  {
    name: "documents",
    label: "PDFs",
    type: "upload",
    relationTo: "documents",
    hasMany: true,
    maxRows: SUMMIT_LIMITS.files,
    admin: { description: "Optional, such as the programme or a report. PDFs of one session or competition are entered there." },
  },
  list("recordings", { noun: "Recording", many: "Recordings", title: "NamedTitle", maxRows: 40, description: "Optional. Videos that belong to no session." }, [
    line("title", 200, { required: true }),
    { ...videoField("A link to one video."), required: true } as TextField,
  ]),
  list("press", { noun: "Report", many: "Reports", label: "Press coverage", title: "PressTitle", maxRows: 60, description: "Optional. Their pages can disappear, so enter the title, the newspaper and the date as well." }, [
    line("title", 300, { required: true }),
    row(line("outlet", 120, { label: "Newspaper or website", width }), day("day", "Date", "Optional.")),
    link("url", "Link", "Optional.", sourceAddress),
  ]),
];

const related: Field[] = [
  { name: "linkedNotice", type: "ui", admin: { components: { Field: "/admin/fields/summit-place#LinkedContent" } } },
  {
    name: "albums",
    label: "Photo albums",
    type: "relationship",
    relationTo: "albums",
    hasMany: true,
    maxRows: 10,
    admin: { allowCreate: false, description: "Optional. Shown while the album itself is published. Publishing this Summit never publishes an album." },
  },
  {
    name: "publications",
    type: "relationship",
    relationTo: "publications",
    hasMany: true,
    maxRows: 10,
    admin: { allowCreate: false, description: "Optional. Volumes of BSDED or Ceteris Paribus that were launched or presented at this Summit. Shown while they are published themselves." },
  },
];

// ——— Private notes ———

const research: Field = {
  name: "research",
  label: false,
  type: "group",
  access: { read: signedInField },
  admin: { hideGutter: true },
  fields: [
    paragraphs("conflicts", 5000, { label: "Where sources disagree", description: "For example two spellings of a name, or two versions of the theme." }),
    paragraphs("missing", 5000, { label: "What is still missing" }),
    list("sources", { noun: "Source", many: "Sources", title: "NamedTitle", maxRows: 100, description: "Where the facts come from." }, [
      line("title", 300, { label: "Source" }),
      link("url", "Link", "", sourceAddress),
      row(
        paragraph("supports", 600, { label: "What it confirms", width: "60%" }),
        { name: "checkedOn", label: "Checked on", type: "date", validate: (value: unknown) => !value || notInTheFuture(value), admin: { width: "40%", date: calendar } },
      ),
    ]),
    paragraphs("remarks", 5000, { label: "Other notes" }),
  ],
};

/** Set by cms/summit-rules.ts and by nothing else. */
const outline: Field = {
  name: "outline",
  type: "group",
  access: { create: nobody, update: nobody },
  admin: { hidden: true },
  fields: [
    ...["people", "sessions", "results", "files", "lost", "copied"].map((name) => ({ name, type: "number" }) as Field),
    ...["introduced", "content"].map((name) => ({ name, type: "checkbox" }) as Field),
  ],
};

export const Summits = publishable({
  slug: "summits",
  labels: { singular: "Summit", plural: "Economics Summits" },
  typescript: { interface: "Summit" },
  admin: {
    group: "News and events",
    description: "One entry for each edition of the Bangladesh Economics Summit, past or to come.",
    useAsTitle: "title",
    defaultColumns: ["title", "_status", "theme", "contents", "updatedAt"],
    // A large Summit is a long record, and the list shows a few words of it.
    enableListViewSelectAPI: true,
    listSearchableFields: ["title", "theme", "slug", "people.name", "sessions.title"],
    preview: (doc) => (doc.id ? previewUrl("summits", doc.id) : null),
  },
  access: {
    create: signedIn,
    delete: signedIn,
    read: publicReadsPublished,
    readVersions: signedIn,
    update: signedIn,
  },
  forceSelect: { title: true, firstPublishedAt: true, outline: true, _status: true },
  defaultPopulate: { slug: true, title: true },
  defaultSort: "-year",
  disableBulkDelete: true,
  disableDuplicate: true,
  trash: true,
  hooks: { afterError: summits.afterError, beforeChange: [checkSummit, summits.name] },
  fields: [
    {
      type: "tabs",
      tabs: [
        { label: "Edition", description: "Which Summit this is, and what introduces it.", fields: edition },
        { label: "Dates & registration", description: "All dates and times are Dhaka time.", fields: dates },
        { label: "People", description: "Speakers, chairs, judges and guests.", fields: people },
        { label: "Programme", description: "Sessions of every day.", fields: sessions },
        { label: "Competitions", description: "What students can enter, and who won.", fields: competitions },
        { label: "Partners", description: "Who supported this Summit.", fields: partners },
        { label: "Media & documents", description: `Up to ${SUMMIT_LIMITS.files} photographs and PDFs in the whole Summit, portraits and logos included.`, fields: media },
        { label: "Related content", description: "Pages of this website that belong to the Summit.", fields: related },
        { label: "Search & sharing", description: "How this page looks in Google and on social media.", fields: [seoFields(page)] },
        { label: "Private notes", description: "Only visible here. Never on the website, and not in the preview.", fields: [research] },
      ],
    },
    { name: "place", type: "ui", admin: { position: "sidebar", components: { Field: "/admin/fields/summit-place#SummitPlace" }, disableListColumn: true } },
    { name: "contents", label: "Contents", type: "ui", admin: { components: { Cell: "/admin/fields/summit-cells#SummitContentsCell", Field: "/admin/fields/nothing#Nothing" } } },
    outline,
    ...nameFields,
    takenField,
    assetClaimField,
  ],
});
