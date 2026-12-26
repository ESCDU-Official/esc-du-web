import "server-only";

import { cache } from "react";
import { cookies, draftMode, headers } from "next/headers";
import { getPayload, type Where } from "payload";
import config from "@payload-config";
import { HOMEPAGE_COMMITTEE_COOKIE } from "@/cms/preview-url";
import { announcementCategories } from "@/content/announcements";
import { eventCategories } from "@/content/events";
import { sampleHomepage } from "@/content/sample-homepage";
import { contact as fallbackContact, type EventItem, type HomepageContent, type Photo } from "@/content/site";
import { framePosition, PORTRAIT_RATIO, type Framing } from "@/lib/portrait";
import { compareTerms, termLabel } from "@/lib/committee";
import { socialPlatforms } from "@/globals/site-settings";
import {
  dayLabel as eventDayLabel,
  deadlineLabel,
  machineDate,
  readDates,
  registrationCloses,
  statusAt,
  timeLabel,
  type EventSpan,
} from "@/lib/event-times";
import type { Announcement, Committee, Document as Pdf, Event, Homepage, HomepageEvent, Media, SiteSetting } from "@/payload-types";

/*
 * The only place where the public website reads from the CMS.
 *
 * Payload's Local API skips access rules unless told otherwise, so every query
 * here goes through `scope()`, which applies them *and* asks for published
 * content. Either one alone keeps drafts private. Linked content that is not
 * published comes back as a bare ID and is dropped below.
 *
 * If the database cannot be reached these functions throw. Next.js then keeps
 * serving the last good page instead of an empty one.
 */

const cms = cache(() => getPayload({ config }));

/** The signed-in Super Admin, if this request is a preview. Checked on every request. */
const previewer = cache(async () => {
  if (!(await draftMode()).isEnabled) return null;
  const { user } = await (await cms()).auth({ headers: await headers() });
  return user;
});

export const isPreview = async () => Boolean(await previewer());

/** The committee that the signed-in Super Admin is trying out on the homepage, if any. */
const homepageCommitteeId = cache(async () => {
  if (!(await previewer())) return undefined;
  const id = (await cookies()).get(HOMEPAGE_COMMITTEE_COOKIE)?.value;
  return id && /^[a-f\d]{24}$/i.test(id) ? id : undefined;
});

async function scope() {
  // While a committee is tried out, everything around it is what visitors see, without other drafts.
  const user = (await homepageCommitteeId()) ? null : await previewer();
  const where: Where = user ? {} : { _status: { equals: "published" } };
  return { draft: Boolean(user), overrideAccess: false, user, where } as const;
}

// ——— Images ———

export type SiteImage = { src: string; alt: string; credit?: string; width: number; height: number; unoptimized: boolean };

type Linked = string | Media | null | undefined;

/** Files kept on the editor's own computer do not exist on the deployed site. */
const missingHere = (media: Media) => media.storage === "local" && Boolean(process.env.VERCEL);

export function toImage(media: Linked, preview = false): SiteImage | undefined {
  if (!media || typeof media !== "object" || !media.url || !media.width || !media.height) return undefined;
  if (missingHere(media) || (!preview && media._status !== "published")) return undefined;
  return {
    src: media.url,
    alt: media.alt ?? "",
    credit: media.credit || undefined,
    width: media.width,
    height: media.height,
    // The image optimizer is not signed in, so it cannot fetch draft images.
    unoptimized: preview,
  };
}

/** Only what a section needs, because client components send their props to the browser. */
function toPhoto(media: Linked, preview: boolean): Photo | undefined {
  const image = toImage(media, preview);
  return image && { src: image.src, alt: image.alt, unoptimized: image.unoptimized };
}

// ——— Documents ———

export type SiteDocument = { href: string; title: string; size: string };

/** Unpublished PDFs arrive as a bare ID and are left out. The link checks access again on every click. */
function toDocuments(list: Announcement["attachments"], preview: boolean): SiteDocument[] {
  return (list ?? []).flatMap((item) => {
    if (typeof item !== "object" || !item.url || (!preview && item._status !== "published")) return [];
    return [{ href: item.url, title: item.title || item.filename || "PDF", size: sizeLabel(item) }];
  });
}

const sizeLabel = ({ filesize }: Pdf) =>
  !filesize ? "" : filesize < 1024 * 1024 ? `${Math.max(1, Math.round(filesize / 1024))} KB` : `${(filesize / 1024 / 1024).toFixed(1)} MB`;

// ——— Site settings ———

export type SiteContact = {
  published: boolean;
  email: string;
  phone?: string;
  address: string;
  mapUrl?: string;
  socials: { label: string; href: string }[];
  seoDescription?: string;
  shareImage?: SiteImage;
};

/** The published settings, or the site's built-in values until there are any. */
export const getSiteSettings = cache(async (): Promise<SiteContact> => {
  const { draft, overrideAccess, user } = await scope();
  const access = { draft, overrideAccess, user };
  const doc = (await (await cms()).findGlobal({ slug: "site-settings", depth: 1, ...access })) as Partial<SiteSetting>;
  const preview = access.draft && Boolean(doc.updatedAt);
  if (!preview && doc._status !== "published") return { published: false, ...fallbackContact };

  return {
    published: true,
    email: doc.email ?? "",
    phone: doc.phone || undefined,
    address: doc.address ?? "",
    mapUrl: doc.mapUrl || undefined,
    socials: (doc.socialLinks ?? []).flatMap(({ platform, url }) =>
      platform && url ? [{ label: socialPlatforms[platform], href: url }] : [],
    ),
    seoDescription: doc.seoDescription || undefined,
    shareImage: toImage(doc.shareImage, preview),
  };
});

// ——— Homepage ———

/**
 * Each section comes from the CMS once it is switched on there and published.
 * From then on it shows exactly what was entered: an empty optional text is
 * left out, never replaced by the sample.
 */
export const getHomepage = cache(async (): Promise<HomepageContent> => {
  const [content, events, committee] = await Promise.all([
    getSections(),
    getHomepageEvents(),
    getHomepageCommittee().then((tried) => tried ?? getCurrentCommittee()),
  ]);
  // A sample introduction speaks of sample content, so it leaves with it.
  const introduction = (name: "committee" | "events") =>
    content[name] === sampleHomepage[name] ? undefined : content[name].description;
  return {
    ...content,
    ...(events && { events: { ...events, description: introduction("events") } }),
    ...(committee && { committee: { members: toMemberCards(committee), description: introduction("committee") } }),
  };
});

async function getSections(): Promise<HomepageContent> {
  const { draft, overrideAccess, user } = await scope();
  const access = { draft, overrideAccess, user };
  const doc = (await (await cms()).findGlobal({ slug: "homepage", depth: 1, ...access })) as Partial<Homepage>;
  const preview = access.draft && Boolean(doc.updatedAt);
  if (!preview && doc._status !== "published") return sampleHomepage;

  const { hero, about, activities, committee, publications, events, gallery } = doc;
  const content = { ...sampleHomepage };
  if (hero?.enabled) content.hero = { lead: hero.lead ?? "" };
  if (about?.enabled) {
    content.about = {
      statement: about.statement ?? "",
      heading: about.heading ?? "",
      paragraph: about.paragraph || undefined,
      facts: (about.facts ?? []).map(({ label, value }) => ({ label: label ?? "", value: value ?? "" })),
    };
  }
  if (activities?.enabled) {
    content.activities = {
      description: activities.description || undefined,
      items: (activities.items ?? []).map(({ title, description, tags, image }) => ({
        title: title ?? "",
        description: description ?? "",
        tags: tags ?? [],
        image: toPhoto(image, preview),
      })),
    };
  }
  // The members and events are added by getHomepage. The issues themselves are still samples.
  if (committee?.enabled) content.committee = { ...content.committee, description: committee.description || undefined };
  if (events?.enabled) content.events = { ...content.events, description: events.description || undefined };
  if (publications?.enabled) {
    content.publications = {
      description: publications.description || undefined,
      journals: content.publications.journals.map((journal) => ({
        ...journal,
        description: publications[journal.slug as "cetpar" | "bsded"] || undefined,
      })),
    };
  }
  if (gallery?.enabled) {
    content.gallery = {
      description: gallery.description || undefined,
      photos: (gallery.photos ?? []).flatMap(({ image, caption, year }) => {
        const photo = toPhoto(image, preview);
        return photo ? [{ ...photo, caption: caption || undefined, year: year || undefined }] : [];
      }),
    };
  }
  return content;
}

const CARDS = 8;
const FEWEST_PAST = 2;

/**
 * The homepage's event cards, once Homepage Events is published: ongoing and
 * upcoming events by date, then the latest past ones. Two places are kept for
 * past events while there are any, so that the Past filter has something to show.
 *
 * Only published events, also in a preview: that is what publishing will show.
 */
async function getHomepageEvents(): Promise<HomepageContent["events"] | null> {
  const { draft, overrideAccess, user } = await scope();
  const payload = await cms();
  const feed = (await payload.findGlobal({ slug: "homepage-events", depth: 0, draft, overrideAccess, user })) as Partial<HomepageEvent>;
  if (!feed.enabled || (!draft && feed._status !== "published")) return null;

  const builtAt = Date.now();
  const now = new Date(builtAt).toISOString();
  const published = { _status: { equals: "published" } };
  const find = async (where: Where, sort: string) =>
    (await payload.find({
      collection: "events",
      depth: 1,
      limit: CARDS,
      overrideAccess: false,
      pagination: false,
      select: eventCardFields,
      sort,
      where: { and: [published, where] },
    })).docs;
  const [current, past] = await Promise.all([
    find({ endsAt: { greater_than: now } }, "startsAt"),
    find({ endsAt: { less_than_equal: now } }, "-endsAt"),
  ]);
  const places = Math.max(CARDS - FEWEST_PAST, CARDS - past.length);
  const items = [...current.slice(0, places), ...past].slice(0, CARDS).flatMap((doc) => toEventCard(doc as Event, builtAt));
  return { items, builtAt };
}

function toEventCard(doc: Event, now: number): EventItem[] {
  const event = toEvent(doc, now, false);
  if (!event.span) return [];
  const { category, date = "", image, language, slug, span, summary, title, venue } = event;
  return [
    {
      slug,
      status: statusAt(now, span),
      span,
      title,
      category,
      language,
      date,
      time: event.several ? event.dateLabel : event.timeLabel,
      venue,
      description: summary,
      image,
      href: `/events/${slug}`,
    },
  ];
}

// ——— Events ———

const eventCardFields = {
  title: true,
  slug: true,
  category: true,
  language: true,
  summary: true,
  featuredImage: true,
  startDate: true,
  endDate: true,
  startTime: true,
  endTime: true,
  timeToBeAnnounced: true,
  venue: true,
  registration: true,
  _status: true,
} as const;

/** Sent to the browser, so only what the lists show. */
export type EventSummary = {
  id: string;
  slug: string;
  title: string;
  category: string;
  language: "bn" | "en";
  summary: string;
  venue?: string;
  image?: Photo;
  /** Missing only in the preview of a draft without a start date. */
  span?: EventSpan;
  date?: string;
  dateLabel: string;
  timeLabel?: string;
  /** Lasts more than one day. */
  several: boolean;
  /** When registration closes, for events that have it. */
  closes?: number;
  /** Only ever true in a preview. */
  draft: boolean;
};

function toEvent(doc: Event, now: number, preview: boolean): EventSummary {
  const dates = readDates(doc);
  const span = dates && { starts: dates.starts, ends: dates.ends, ...(dates.allDay && { allDay: true }) };
  const past = Boolean(span && statusAt(now, span) === "past");
  const { registration } = doc;
  return {
    id: String(doc.id),
    slug: doc.slug,
    title: doc.title || "Untitled event",
    category: doc.category ? eventCategories[doc.category] : "Uncategorised",
    language: doc.language ?? "en",
    summary: doc.summary ?? "",
    venue: doc.venue || undefined,
    image: toPhoto(doc.featuredImage, preview),
    span,
    date: dates && machineDate(dates),
    dateLabel: dates ? eventDayLabel(dates.firstDay, dates.lastDay) : "No date yet",
    timeLabel: dates && (doc.timeToBeAnnounced ? (past ? undefined : "Time to be announced") : timeLabel(dates)),
    several: Boolean(dates && dates.firstDay !== dates.lastDay),
    closes: dates && !past && registration?.type === "link" ? registrationCloses(registration, dates) : undefined,
    draft: preview && doc._status !== "published",
  };
}

/** Every event, the newest first. Descriptions and files stay in the database. */
export const getEvents = cache(async (): Promise<{ events: EventSummary[]; builtAt: number }> => {
  const access = await scope();
  const { docs } = await (await cms()).find({
    collection: "events",
    depth: 1,
    pagination: false,
    select: eventCardFields,
    sort: ["-startsAt", "-createdAt"],
    ...access,
  });
  const builtAt = Date.now();
  return { events: docs.map((doc) => toEvent(doc as Event, builtAt, access.draft)), builtAt };
});

export type EventPage = EventSummary & {
  body: Event["body"] | null;
  cover?: SiteImage;
  documents: SiteDocument[];
  /** For each link: missing once it is of no more use, so that it is not in the page at all. */
  onlineLink?: string;
  registrationLink?: string;
  deadlineLabel?: string;
  seo: { title: string; description: string; image?: SiteImage };
  preview: boolean;
  builtAt: number;
};

export const getEvent = cache(async (slug: string): Promise<EventPage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "events",
    depth: 2,
    limit: 1,
    pagination: false,
    ...access,
    where: { ...where, slug: { equals: slug } },
  });
  const doc = docs[0];
  if (!doc) return null;

  const builtAt = Date.now();
  const event = toEvent(doc, builtAt, access.draft);
  const cover = toImage(doc.featuredImage, access.draft);
  return {
    ...event,
    body: doc.body ?? null,
    cover,
    documents: toDocuments(doc.attachments, access.draft),
    onlineLink: event.span && builtAt < event.span.ends ? doc.onlineLink || undefined : undefined,
    registrationLink: event.closes && builtAt < event.closes ? doc.registration?.link || undefined : undefined,
    deadlineLabel: doc.registration && deadlineLabel(doc.registration),
    seo: {
      title: doc.seo?.title || event.title,
      description: doc.seo?.description || event.summary,
      image: toImage(doc.seo?.image, access.draft) ?? cover,
    },
    preview: access.draft,
    builtAt,
  };
});

// ——— Committees ———

export type SiteMember = { name: string; position?: string; detail?: string; profile?: string; image?: Photo };

export type SiteCommittee = {
  title: string;
  introduction?: string;
  photo?: SiteImage;
  members: SiteMember[];
  /** Only ever true in a preview. */
  draft: boolean;
};

function toPortrait(media: Linked, framing: Framing, preview: boolean): Photo | undefined {
  const photo = toPhoto(media, preview);
  if (!photo || typeof media !== "object" || !media?.width || !media.height) return photo;
  // A wide photograph is cropped at the sides, so more of its pixels are needed to fill the frame.
  const spread = media.width / media.height / PORTRAIT_RATIO;
  return { ...photo, position: framePosition(framing), ...(spread > 1.05 && { spread: Number(spread.toFixed(2)) }) };
}

const nameOf = (doc: Pick<Committee, "endYear" | "startYear" | "title">) => doc.title || termLabel(doc) || "Untitled committee";

/** With `latest`, the newest draft, for the signed-in Super Admin only. */
export const getCommittee = cache(async (id: string, latest = false): Promise<SiteCommittee | null> => {
  const user = latest ? await previewer() : null;
  const { where, ...access } = user ? ({ draft: true, overrideAccess: false, user, where: {} } as const) : await scope();
  const { docs } = await (await cms()).find({
    collection: "committees",
    depth: 1,
    limit: 1,
    pagination: false,
    ...access,
    where: { ...where, id: { equals: id } },
  });
  const doc = docs[0];
  if (!doc) return null;
  return {
    title: nameOf(doc),
    introduction: doc.introduction || undefined,
    photo: toImage(doc.photo, access.draft),
    members: (doc.members ?? []).map(({ detail, frameX, frameY, name, photo, position, profile }) => ({
      name: name || "Unnamed member",
      position: position || undefined,
      detail: detail || undefined,
      profile: profile || undefined,
      image: toPortrait(photo, { frameX, frameY }, access.draft),
    })),
    draft: access.draft && doc._status !== "published",
  };
});

const currentCommitteeId = cache(async () => {
  const { committee } = await (await cms()).findGlobal({ slug: "current-committee", depth: 0, overrideAccess: false });
  return committee ? String(typeof committee === "object" ? committee.id : committee) : null;
});

/** The committee in office, or nothing until one has been chosen in the admin. */
export const getCurrentCommittee = cache(async () => {
  const id = await currentCommitteeId();
  return id ? getCommittee(id) : null;
});

/** The committee being tried out on the homepage, with its latest draft. Nothing for visitors. */
export const getHomepageCommittee = cache(async () => {
  const id = await homepageCommitteeId();
  return id ? getCommittee(id, true) : null;
});

const toMemberCards = ({ members, title }: SiteCommittee): HomepageContent["committee"]["members"] =>
  members.slice(0, CARDS).map(({ image, name, position }) => ({ name, role: position, session: title, image }));

export type ArchivedCommittee = {
  id: string;
  /** The last part of the page's address, such as "2020-22". */
  address: string;
  title: string;
  size: number;
  first: Pick<SiteMember, "name" | "position">[];
};

const FIRST = 3;

/**
 * The Hall of Fame, the latest first: published committees whose term is not
 * later than that of the current one. A committee published before it takes
 * office is therefore not history yet, and the access rule leaves it out. Published content only, also in a preview.
 */
export const getArchive = cache(async (): Promise<{ current: { id: string; address: string } | null; former: ArchivedCommittee[] }> => {
  const [{ docs }, currentId] = await Promise.all([
    (await cms()).find({
      collection: "committees",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      select: { endYear: true, members: { name: true, position: true }, slug: true, startYear: true, title: true },
      sort: "createdAt",
      where: { _status: { equals: "published" } },
    }),
    currentCommitteeId(),
  ]);
  const committees = docs as Committee[];
  const current = committees.find((doc) => doc.id === currentId);
  if (!current) return { current: null, former: [] };

  return {
    current: { id: current.id, address: current.slug ?? "" },
    former: committees
      .filter((doc) => doc.id !== currentId && doc.slug && compareTerms(doc, current) <= 0)
      .sort((a, b) => compareTerms(b, a))
      .map((doc) => ({
        id: doc.id,
        address: doc.slug!,
        title: nameOf(doc),
        size: doc.members?.length ?? 0,
        first: (doc.members ?? []).slice(0, FIRST).map(({ name, position }) => ({ name: name ?? "", position: position || undefined })),
      })),
  };
});

// ——— Announcements ———

export type AnnouncementSummary = {
  id: string;
  title: string;
  slug: string;
  category: string;
  language: "bn" | "en";
  summary: string;
  date: string;
  dateLabel: string;
  deadlineLabel?: string;
  closed: boolean;
  pinned: boolean;
  /** Only ever true in a preview. */
  draft: boolean;
  image?: SiteImage;
};

export type AnnouncementPage = AnnouncementSummary & {
  body: Announcement["body"] | null;
  documents: SiteDocument[];
  action?: { label: string; url: string };
  seo: { title: string; description: string; image?: SiteImage };
  preview: boolean;
};

const TZ = "Asia/Dhaka";
const day = (date: string | number) => new Date(date).toLocaleDateString("en-CA", { timeZone: TZ });
const dayLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
const hasPassed = (date: string) => day(date) < day(Date.now());

function toSummary(doc: Announcement, preview: boolean): AnnouncementSummary {
  // Drafts may be incomplete, so nothing is taken for granted.
  const date = doc.publicationDate ?? doc.createdAt;
  return {
    id: String(doc.id),
    title: doc.title || "Untitled announcement",
    slug: doc.slug,
    category: doc.category ? announcementCategories[doc.category] : "Uncategorised",
    language: doc.language ?? "en",
    summary: doc.summary ?? "",
    date: day(date),
    dateLabel: dayLabel(date),
    deadlineLabel: doc.deadline ? dayLabel(doc.deadline) : undefined,
    closed: Boolean(doc.deadline && hasPassed(doc.deadline)),
    pinned: Boolean(doc.pinnedUntil && !hasPassed(doc.pinnedUntil)),
    draft: preview && doc._status !== "published",
    image: toImage(doc.featuredImage, preview),
  };
}

/** Every announcement, pinned ones first and then the newest. */
export const getAnnouncements = cache(async (): Promise<AnnouncementSummary[]> => {
  const access = await scope();
  const { docs } = await (await cms()).find({
    collection: "announcements",
    depth: 1,
    pagination: false,
    sort: ["-publicationDate", "-createdAt"],
    ...access,
  });
  const list = docs.map((doc) => toSummary(doc, access.draft));
  return [...list.filter((a) => a.pinned), ...list.filter((a) => !a.pinned)];
});

export const getAnnouncement = cache(async (slug: string): Promise<AnnouncementPage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "announcements",
    depth: 2,
    limit: 1,
    pagination: false,
    ...access,
    where: { ...where, slug: { equals: slug } },
  });
  const doc = docs[0];
  if (!doc) return null;

  const summary = toSummary(doc, access.draft);
  return {
    ...summary,
    body: doc.body ?? null,
    documents: toDocuments(doc.attachments, access.draft),
    action: doc.action?.label && doc.action.url ? { label: doc.action.label, url: doc.action.url } : undefined,
    seo: {
      title: doc.seo?.title || summary.title,
      description: doc.seo?.description || summary.summary,
      image: toImage(doc.seo?.image, access.draft) ?? summary.image,
    },
    preview: access.draft,
  };
});
