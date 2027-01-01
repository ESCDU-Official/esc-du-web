import "server-only";

import { cache } from "react";
import { cookies, draftMode, headers } from "next/headers";
import { getPayload, type Where } from "payload";
import config from "@payload-config";
import { photoAddress } from "@/cms/photo-copies";
import { HOMEPAGE_COMMITTEE_COOKIE, HOMEPAGE_ISSUE_COOKIE } from "@/cms/preview-url";
import { albumDate } from "@/content/albums";
import { announcementCategories } from "@/content/announcements";
import { readingMinutes, type BlogTopic } from "@/content/blog";
import { bookAddress, disciplineKeys, disciplinesOf, priceEnds, priceLabel, priceShows, type ContributorRole, type Discipline, type PlaceKind, type ReadingLevel } from "@/content/books";
import { digestEditions, editionDescription, editionKeys, editionTitle, isEdition, namesIn, type EditionKey } from "@/content/digest";
import { eventCategories } from "@/content/events";
import {
  contentLanguages,
  isMonth,
  isSeries,
  issueAddress,
  issueDate,
  issueTitle,
  pagesLabel,
  publicationSeries,
  seriesKeys,
  type SeriesKey,
} from "@/content/publications";
import { resourceAddress, isResourceSection, sectionHas, showsLicence, type ResourceSection, type ResourceSubject, type ResourceType } from "@/content/resources";
import { sampleHomepage } from "@/content/sample-homepage";
import { contact as fallbackContact, SUMMIT_ARCHIVE, summitLinks, summitNotes, type EventItem, type HomepageContent, type IssueCover, type Journal, type NavLink, type Photo, type ShelfIssue } from "@/content/site";
import {
  competitionKinds,
  competitionRegistration,
  datesOf,
  isStopped,
  ordinal,
  phaseOf,
  programmeOf,
  registrationForEvent,
  registrationOf,
  sessionKinds,
  sessionRoles,
  slotOf,
  summitDateLabel,
  summitFormats,
  type Participant,
  type Registration,
  type SummitDates,
  type SummitPhase,
} from "@/content/summits";
import { videoId } from "@/content/video";
import { framePosition, PORTRAIT_RATIO, type Framing } from "@/lib/portrait";
import { compareTerms, termLabel } from "@/lib/committee";
import { socialPlatforms } from "@/globals/site-settings";
import {
  dayLabel as eventDayLabel,
  deadlineLabel,
  dhakaDay,
  formatTime,
  machineDate,
  readDates,
  registrationCloses,
  statusAt,
  timeLabel,
  type EventSpan,
} from "@/lib/event-times";
import type { About, Album, Announcement, BlogArticle, Book, BookArchive, Committee, DigestEdition, Document as Pdf, Event, Homepage, FairworkPledge, HomepageEvent, Media, Publication, PublicationSeries, Resource, ResourcePages, SiteSetting, Summit, SummitOverview } from "@/payload-types";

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

/** The same for an issue: its ID, or "feed" for the published ones. */
const homepageIssueId = cache(async () => {
  if (!(await previewer())) return undefined;
  const id = (await cookies()).get(HOMEPAGE_ISSUE_COOKIE)?.value;
  return id && /^([a-f\d]{24}|feed)$/i.test(id) ? id : undefined;
});

async function scope() {
  // While a committee or an issue is tried out, everything around it is what visitors see, without other drafts.
  const trying = (await homepageCommitteeId()) || (await homepageIssueId());
  const user = trying ? null : await previewer();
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
    src: photoAddress(media as Media),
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
  const [content, issues, series, events, committee] = await Promise.all([
    getSections(),
    getHomepageIssues(),
    getSeries(),
    getHomepageEvents(),
    getHomepageCommittee().then((tried) => tried ?? getCurrentCommittee()),
  ]);
  // A sample introduction speaks of sample content, so it leaves with it.
  const introduction = (name: "committee" | "events" | "publications") =>
    content[name] === sampleHomepage[name] ? undefined : content[name].description;
  const journals = (issues?.journals ?? content.publications.journals).map((journal) => ({
    ...journal,
    // Only a sample keeps its sample text, until the real one is published.
    description: series[journal.series].description ?? (issues || series.written ? undefined : journal.description),
  }));
  return {
    ...content,
    publications: {
      description: issues ? introduction("publications") : content.publications.description,
      shelf: issues?.shelf ?? content.publications.shelf,
      journals,
    },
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
  // The members, events and issues are added by getHomepage.
  if (committee?.enabled) content.committee = { ...content.committee, description: committee.description || undefined };
  if (events?.enabled) content.events = { ...content.events, description: events.description || undefined };
  if (publications?.enabled) {
    content.publications = {
      ...content.publications,
      description: publications.description || undefined,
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
  // Cards say nothing about registration, so a Summit changes nothing here.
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

/** The published Summit that an event belongs to. `registration`: what it says about registering for the event, when it speaks for it. */
type EventSummit = { href: string; registration?: Registration; title: string };

/**
 * The published Summits that events belong to. Such an event can look open in
 * its own entry while its Summit has been cancelled. Also in a preview only
 * what visitors can open. Events without a Summit are not in the list.
 */
const getSummitsOfEvents = cache(async (): Promise<Map<string, EventSummit>> => {
  const { docs } = await (await cms()).find({
    collection: "summits",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    select: { dateNote: true, datesToBeAnnounced: true, endDate: true, event: true, registration: true, startDate: true, state: true, title: true, year: true },
    sort: "-year",
    where: { and: [{ _status: { equals: "published" } }, { event: { exists: true } }] },
  });
  const now = Date.now();
  const ids = new Set(docs.flatMap(({ event }) => idOf(event) ?? []));
  return new Map(
    [...ids].map((id) => {
      const summits = docs.filter(({ event }) => idOf(event) === id);
      const [{ title, year }] = summits;
      return [id, { href: `/summits/${year}`, registration: registrationForEvent(summits, now), title: `${title}, ${year}` }];
    }),
  );
});
const idOf = (value: string | { id: string } | null | undefined) => (value && typeof value === "object" ? value.id : value) || undefined;

/** Long over: the page then says "Registration closed", not "No registration required". */
const CLOSED = 1;

function toEvent(doc: Event, now: number, preview: boolean, summit?: Registration): EventSummary {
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
    closes: !dates || past ? undefined : summit ? (summit.state === "open" ? summit.closes : CLOSED) : registration?.type === "link" ? registrationCloses(registration, dates) : undefined,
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
  const summits = await getSummitsOfEvents();
  const builtAt = Date.now();
  return { events: docs.map((doc) => toEvent(doc as Event, builtAt, access.draft, summits.get(doc.id)?.registration)), builtAt };
});

export type EventPage = EventSummary & {
  body: Event["body"] | null;
  cover?: SiteImage;
  documents: SiteDocument[];
  /** For each link: missing once it is of no more use, so that it is not in the page at all. */
  onlineLink?: string;
  registrationLink?: string;
  deadlineLabel?: string;
  /** The published Summit that it belongs to. */
  summit?: { href: string; title: string };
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

  const belongsTo = (await getSummitsOfEvents()).get(doc.id);
  const summit = belongsTo?.registration;
  const builtAt = Date.now();
  const event = toEvent(doc, builtAt, access.draft, summit);
  const registrationLink = summit ? summit.state === "open" && summit.link : doc.registration?.link;
  const cover = toImage(doc.featuredImage, access.draft);
  return {
    ...event,
    body: doc.body ?? null,
    cover,
    documents: toDocuments(doc.attachments, access.draft),
    // Nobody should join something that its Summit has cancelled or postponed.
    onlineLink: event.span && builtAt < event.span.ends && summit?.state !== "stopped" ? doc.onlineLink || undefined : undefined,
    registrationLink: event.closes && builtAt < event.closes ? registrationLink || undefined : undefined,
    deadlineLabel: summit ? ("deadlineLabel" in summit ? summit.deadlineLabel : undefined) : doc.registration && deadlineLabel(doc.registration),
    summit: belongsTo && { href: belongsTo.href, title: belongsTo.title },
    seo: {
      title: doc.seo?.title || event.title,
      description: doc.seo?.description || event.summary,
      image: toImage(doc.seo?.image, access.draft) ?? cover,
    },
    preview: access.draft,
    builtAt,
  };
});

// ——— Publications ———

const SHELF = 6;
const ROWS = 3;

export type SiteSeries = { description?: string; about?: string; issn?: string };

/**
 * What is said about each series: from Publication Series, once that is
 * published. Until then the short descriptions are the ones in the Homepage,
 * where they used to be. `written` is false while there is neither.
 */
export const getSeries = cache(async (): Promise<Record<SeriesKey, SiteSeries> & { written: boolean }> => {
  const { draft, overrideAccess, user } = await scope();
  const payload = await cms();
  const access = { depth: 0, draft, overrideAccess, user } as const;
  const doc = (await payload.findGlobal({ slug: "publication-series", ...access })) as Partial<PublicationSeries>;
  if (doc._status === "published" || (draft && doc.updatedAt)) {
    const read = ({ about, description, issn }: NonNullable<PublicationSeries["bsded"]> = {}): SiteSeries => ({
      about: about || undefined,
      description: description || undefined,
      issn: issn || undefined,
    });
    return { "ceteris-paribus": read(doc.ceterisParibus), bsded: read(doc.bsded), written: true };
  }
  const homepage = (await payload.findGlobal({ slug: "homepage", ...access })) as Partial<Homepage>;
  const texts = homepage._status === "published" || draft ? homepage.publications : undefined;
  if (!texts?.enabled) return { "ceteris-paribus": {}, bsded: {}, written: false };
  return {
    "ceteris-paribus": { description: texts.cetpar || undefined },
    bsded: { description: texts.bsded || undefined },
    written: true,
  };
});

const issueCardFields = {
  title: true,
  slug: true,
  series: true,
  volume: true,
  theme: true,
  year: true,
  month: true,
  historical: true,
  cover: true,
  pdf: true,
  readingLink: true,
  summary: true,
  _status: true,
} as const;

/** A PDF in private storage: to read, to save, and how large it is. */
export type SitePdf = { read: string; download: string; size: string };
/** An address on another website, and the name of that website. */
export type SiteLink = { href: string; host: string };

/** What there is to open. Unpublished PDFs arrive as a bare ID and are left out. */
function toReading(file: string | Pdf | null | undefined, address: string | null | undefined, preview: boolean): { pdf?: SitePdf; link?: SiteLink } {
  const [pdf] = toDocuments(file ? [file] : [], preview);
  const host = address ? hostOf(address) : undefined;
  return {
    pdf: pdf && { read: pdf.href, download: `${pdf.href}?download=1`, size: pdf.size },
    link: host ? { href: address!, host } : undefined,
  };
}

export type IssueSummary = {
  id: string;
  /** The page's address. */
  href: string;
  series: SeriesKey;
  volume: number;
  title: string;
  theme?: string;
  date?: string;
  summary?: string;
  cover: IssueCover;
  pdf?: SitePdf;
  link?: SiteLink;
  /** An older issue of which something is not known. */
  archive: boolean;
  /** Only ever true in a preview. */
  draft: boolean;
};

const hostOf = (address: string) => {
  try {
    const { hostname, protocol } = new URL(address);
    return protocol === "https:" ? hostname.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
};

/** Drafts without a series or a volume have no place on the website, so they are left out. */
function toIssue(doc: Publication, preview: boolean): IssueSummary[] {
  const { month, series, volume, year } = doc;
  const address = issueAddress({ series, volume });
  if (!address || !isSeries(series)) return [];
  const image = toImage(doc.cover, preview);
  const theme = doc.theme || undefined;
  const date = issueDate({ month, year });
  const { link, pdf } = toReading(doc.pdf, doc.readingLink, preview);
  return [
    {
      id: String(doc.id),
      href: `/publications/${address}`,
      series,
      volume,
      title: issueTitle(doc)!,
      theme,
      date,
      summary: doc.summary || undefined,
      cover: {
        series,
        photo: image && { src: image.src, alt: image.alt, width: image.width, height: image.height, unoptimized: image.unoptimized },
        number: `Volume ${String(volume).padStart(2, "0")}`,
        theme,
        date,
        curve: ((volume - 1) % 6) + 1,
      },
      pdf,
      link,
      archive: Boolean(doc.historical) && !(date && image && doc.summary && (pdf || link)),
      draft: preview && doc._status !== "published",
    },
  ];
}

/** Every volume, the latest first. The order is by number, because the dates of some are not known. */
export const getIssues = cache(async (series: SeriesKey): Promise<IssueSummary[]> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "publications",
    depth: 1,
    pagination: false,
    select: issueCardFields,
    sort: "-volume",
    ...access,
    where: { ...where, series: { equals: series } },
  });
  return docs.flatMap((doc) => toIssue(doc as Publication, access.draft));
});

export type SiteArticle = { title: string; authors?: string; pages?: string };

export type IssuePage = IssueSummary & {
  articles: SiteArticle[];
  body: Publication["description"] | null;
  credits: { role: string; names: string }[];
  language?: string;
  seo: { title: string; description?: string; image?: SiteImage };
  preview: boolean;
};

const toArticles = (list: Publication["articles"]): SiteArticle[] =>
  (list ?? []).flatMap(({ authors, pages, title }) => (title ? [{ title, authors: authors || undefined, pages: pages || undefined }] : []));

export const getIssue = cache(async (address: string): Promise<IssuePage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "publications",
    depth: 2,
    limit: 1,
    pagination: false,
    ...access,
    where: { ...where, slug: { equals: address } },
  });
  const doc = docs[0];
  const [issue] = doc ? toIssue(doc, access.draft) : [];
  if (!issue) return null;
  return {
    ...issue,
    articles: toArticles(doc.articles),
    body: doc.description ?? null,
    credits: (doc.credits ?? []).flatMap(({ names, role }) => (names && role ? [{ names, role }] : [])),
    language: doc.language ? contentLanguages[doc.language] : undefined,
    seo: {
      title: doc.seo?.title || issue.title,
      description: doc.seo?.description || issue.summary,
      image: toImage(doc.seo?.image, access.draft) ?? toImage(doc.cover, access.draft),
    },
    preview: access.draft,
  };
});

/** Where an item is now whose number or month was corrected after it was published. */
async function findMoved(collection: "monthly-digest" | "publications" | "summits", address: string): Promise<string | null> {
  const { docs } = await (await cms()).find({
    collection: collection as "publications",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    pagination: false,
    select: { slug: true },
    sort: "-firstPublishedAt",
    where: { and: [{ _status: { equals: "published" } }, { formerSlugs: { in: [address] } }] },
  });
  return docs[0]?.slug ?? null;
}
export const getMovedIssue = cache((address: string) => findMoved("publications", address));
export const getMovedEdition = cache((address: string) => findMoved("monthly-digest", address));
export const getMovedSummit = cache((address: string) => findMoved("summits", address));

/** The issue being tried out on the homepage, with its latest draft. Nothing for visitors. */
export const getHomepageIssue = cache(async () => {
  const id = await homepageIssueId();
  if (!id) return null;
  if (id === "feed") return { doc: null, title: null };
  const { docs } = await (await cms()).find({
    collection: "publications",
    depth: 1,
    draft: true,
    limit: 1,
    overrideAccess: false,
    pagination: false,
    user: await previewer(),
    where: { id: { equals: id } },
  });
  const doc = docs[0] as Publication | undefined;
  return doc ? { doc, title: issueTitle(doc) ?? "Unfinished issue" } : null;
});

/**
 * The homepage's issues, once they have been switched on: the latest three
 * volumes of each series in turn. A series with fewer leaves its places to the
 * other. Only published issues, plus the one being tried out.
 */
const getHomepageIssues = cache(async (): Promise<{ shelf: ShelfIssue[]; journals: Journal[]; shown: string[] } | null> => {
  const payload = await cms();
  const [{ active }, tried] = await Promise.all([
    payload.findGlobal({ slug: "publication-feed", depth: 0, overrideAccess: false }),
    getHomepageIssue(),
  ]);
  if (!active && !tried) return null;

  const lists = await Promise.all(
    seriesKeys.map(async (series) => {
      const { docs } = await payload.find({
        collection: "publications",
        depth: 1,
        limit: SHELF,
        overrideAccess: false,
        pagination: false,
        select: { ...issueCardFields, articles: true },
        sort: "-volume",
        where: { and: [{ _status: { equals: "published" } }, { series: { equals: series } }, ...(tried?.doc ? [{ id: { not_equals: tried.doc.id } }] : [])] },
      });
      const read = (doc: Publication, preview: boolean) => toIssue(doc, preview).map((issue) => ({ ...issue, articles: toArticles(doc.articles).slice(0, ROWS) }));
      const issues = docs.flatMap((doc) => read(doc as Publication, false));
      if (tried?.doc?.series === series) issues.push(...read(tried.doc, true));
      return issues.sort((a, b) => b.volume - a.volume).slice(0, SHELF);
    }),
  );

  const [first, second] = lists;
  const counts = [first, second].map((own, i) => Math.min(own.length, Math.max(ROWS, SHELF - lists[1 - i].length)));
  const shelf = Array.from({ length: SHELF }, (_, k) => lists.flatMap((list, i) => (k < counts[i] ? [list[k]] : []))).flat();
  return {
    shown: shelf.map((issue) => issue.id),
    shelf: shelf.map(({ cover, href, id, series, theme, volume }) => ({
      key: id,
      href,
      cover,
      label: publicationSeries[series].short,
      title: `Volume ${volume}${theme ? `: ${theme}` : ""}`,
    })),
    journals: seriesKeys.map((series, i) => {
      const [latest] = lists[i];
      const href = `/publications/${series}`;
      if (!latest) return { series, href, rows: [] };
      if (latest.articles.length) {
        return {
          series,
          href,
          rowsLabel: `Articles in Volume ${latest.volume}`,
          rows: latest.articles.map(({ authors, pages, title }) => ({ title, detail: authors, note: pages && pagesLabel(pages), href: latest.href })),
        };
      }
      return {
        series,
        href,
        rowsLabel: "Recent volumes",
        rows: lists[i].slice(0, ROWS).map((issue) => ({
          title: `Volume ${issue.volume}`,
          detail: issue.theme,
          note: issue.date,
          href: issue.href,
        })),
      };
    }),
  };
});

/** For the preview bar: which issue is tried out, and whether it is among those the homepage has room for. */
export const getTriedIssue = cache(async () => {
  const tried = await getHomepageIssue();
  if (!tried) return null;
  const shown = !tried.doc || Boolean((await getHomepageIssues())?.shown.includes(tried.doc.id));
  return { title: tried.title, shown };
});

// ——— Photo albums ———

export type AlbumPhoto = SiteImage & {
  /** A smaller copy of the same photograph, for grids. */
  grid: string;
  caption?: string;
};

function toAlbumPhoto(media: Linked, preview: boolean): AlbumPhoto | undefined {
  const image = toImage(media, preview);
  return image && { ...image, grid: photoAddress(media as Media, true) };
}

/** Sent to the browser, so only what the lists show. */
export type AlbumSummary = {
  id: string;
  href: string;
  title: string;
  language: "bn" | "en";
  year?: number;
  dateLabel?: string;
  count: number;
  cover?: Pick<AlbumPhoto, "alt" | "grid" | "height" | "unoptimized" | "width">;
  /** Only ever true in a preview. */
  draft: boolean;
};

const albumFields = { title: true, slug: true, language: true, date: true, year: true, photoCount: true, _status: true } as const;
/** Within a year, dated albums come first, because the others have no place among them. */
const albumOrder = ["-year", "-date", "-createdAt"];

function toAlbum(doc: Album, preview: boolean): AlbumSummary {
  const cover = toAlbumPhoto(doc.front, preview);
  return {
    id: String(doc.id),
    href: `/gallery/${doc.slug}`,
    title: doc.title || "Untitled album",
    language: doc.language ?? "en",
    year: doc.year ?? undefined,
    dateLabel: albumDate(doc),
    count: doc.photoCount ?? 0,
    cover: cover && { alt: cover.alt, grid: cover.grid, height: cover.height, unoptimized: cover.unoptimized, width: cover.width },
    draft: preview && doc._status !== "published",
  };
}

/** Every album, the latest first, with its cover only. The other photographs stay in the database. */
export const getAlbums = cache(async (): Promise<AlbumSummary[]> => {
  const access = await scope();
  const { docs } = await (await cms()).find({
    collection: "albums",
    depth: 1,
    pagination: false,
    select: { ...albumFields, front: true },
    sort: albumOrder,
    ...access,
  });
  return docs.map((doc) => toAlbum(doc as Album, access.draft));
});

/** The published albums of an event, for its page. */
export const getEventAlbums = cache(async (event: string): Promise<AlbumSummary[]> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "albums",
    depth: 0,
    pagination: false,
    select: albumFields,
    sort: albumOrder,
    ...access,
    where: { ...where, event: { equals: event } },
  });
  return docs.map((doc) => toAlbum(doc as Album, access.draft));
});

export type AlbumPage = AlbumSummary & {
  summary?: string;
  photos: AlbumPhoto[];
  event?: { href: string; title: string; language: "bn" | "en" };
  seo: { title: string; description?: string; image?: SiteImage };
};

export const getAlbum = cache(async (slug: string): Promise<AlbumPage | null> => {
  const { where, ...access } = await scope();
  const payload = await cms();
  const { docs } = await payload.find({
    collection: "albums",
    depth: 1,
    limit: 1,
    pagination: false,
    populate: { events: { language: true, slug: true, title: true } },
    ...access,
    where: { ...where, slug: { equals: slug } },
  });
  const doc = docs[0];
  if (!doc) return null;

  const album = toAlbum(doc, access.draft);
  const photos = (doc.photos ?? []).flatMap(({ caption, image }) => {
    const photo = toAlbumPhoto(image, access.draft);
    return photo ? [{ ...photo, caption: caption || undefined }] : [];
  });
  // An event that is not published arrives as a bare ID.
  const event = doc.event && typeof doc.event === "object" && doc.event.slug ? doc.event : undefined;
  return {
    ...album,
    count: photos.length,
    summary: doc.summary || undefined,
    photos,
    event: event && { href: `/events/${event.slug}`, title: event.title || "Untitled event", language: event.language ?? "en" },
    seo: {
      title: doc.seo?.title || album.title,
      description: doc.seo?.description || doc.summary || undefined,
      image: toImage(doc.seo?.image, access.draft) ?? toImage(doc.front, access.draft),
    },
  };
});

/** The albums before and after this one in the Gallery. */
export const getAlbumNeighbours = cache(async (id: string) => {
  const access = await scope();
  const { docs } = await (await cms()).find({
    collection: "albums",
    depth: 0,
    pagination: false,
    select: albumFields,
    sort: albumOrder,
    ...access,
  });
  const i = docs.findIndex((doc) => String(doc.id) === id);
  const read = (doc: (typeof docs)[number] | undefined) => (doc ? toAlbum(doc as Album, access.draft) : undefined);
  return { newer: i > 0 ? read(docs[i - 1]) : undefined, older: i < 0 ? undefined : read(docs[i + 1]) };
});

// ——— Economics Summits ———

const summitCardFields = {
  title: true,
  slug: true,
  number: true,
  year: true,
  theme: true,
  language: true,
  summary: true,
  cover: true,
  state: true,
  startDate: true,
  endDate: true,
  datesToBeAnnounced: true,
  dateNote: true,
  format: true,
  venues: true,
  _status: true,
} as const;

export type SummitSummary = {
  id: string;
  /** Empty only in the preview of a draft without a year. */
  href?: string;
  title: string;
  number?: number;
  year?: number;
  theme?: string;
  language: "bn" | "en";
  summary?: string;
  cover?: SiteImage;
  phase: SummitPhase;
  dateLabel?: string;
  format?: string;
  venues: { name: string; address?: string; mapUrl?: string }[];
  /** Only ever true in a preview. */
  draft: boolean;
};

function toSummit(doc: Summit, now: number, preview: boolean): SummitSummary {
  return {
    id: String(doc.id),
    href: doc.year ? `/summits/${doc.year}` : undefined,
    title: doc.title || "Unfinished Summit",
    number: doc.number ?? undefined,
    year: doc.year ?? undefined,
    theme: doc.theme || undefined,
    language: doc.language ?? "en",
    summary: doc.summary || undefined,
    cover: toImage(doc.cover, preview),
    phase: phaseOf(doc, now),
    dateLabel: summitDateLabel(doc, now),
    format: doc.format ? summitFormats[doc.format] : undefined,
    venues: (doc.venues ?? []).flatMap(({ address, mapUrl, name }) => (name ? [{ name, address: address || undefined, mapUrl: mapUrl || undefined }] : [])),
    draft: preview && doc._status !== "published",
  };
}

const published = { overrideAccess: false, pagination: false, where: { _status: { equals: "published" } } } as const;

/** An edition as the page about all of them shows it. */
export type SummitEntry = SummitSummary & {
  dates: SummitDates;
  notice?: string;
  /** Its photograph, or else its poster. */
  picture?: SiteImage;
  onlineLink?: string;
  registration: Registration;
  /** Not in the CMS yet: only the note at its address. */
  note: boolean;
};

const eventDates = { endDate: true, endTime: true, registration: true, startDate: true, startTime: true, timeToBeAnnounced: true } as const;

/** The notes of the pages from before the CMS that no published edition has replaced, not even under a corrected year. */
const notesBeside = (editions: { number?: number | null; year?: number | null }[]) =>
  summitNotes.filter((note) => !editions.some(({ number, year }) => number === note.number || year === note.year));

/**
 * Every edition that visitors can open, the latest first. Also in a preview
 * without drafts. Programmes, people and results stay in the database.
 */
export const getSummits = cache(async (): Promise<{ builtAt: number; editions: SummitEntry[] }> => {
  const payload = await cms();
  const found = await payload.find({
    collection: "summits",
    depth: 1,
    populate: { events: { slug: true } },
    select: { ...summitCardFields, event: true, notice: true, onlineLink: true, poster: true, registration: true },
    ...published,
  });
  const docs = found.docs as Summit[];
  const builtAt = Date.now();
  // Only one that is still to come can need its event, which says how to register.
  const waiting = docs.filter((doc) => doc.registration?.source === "event" && ["ongoing", "upcoming"].includes(phaseOf(doc, builtAt)));
  const ids = waiting.flatMap(({ event }) => idOf(event) ?? []);
  const events = ids.length
    ? (await payload.find({ collection: "events", depth: 0, select: eventDates, ...published, where: { and: [published.where, { id: { in: ids } }] } })).docs
    : [];
  const editions = docs.map((doc): SummitEntry => {
    const summit = toSummit(doc, builtAt, false);
    const goesOn = summit.phase === "ongoing" || summit.phase === "upcoming";
    return {
      ...summit,
      dates: { year: doc.year, startDate: doc.startDate, endDate: doc.endDate, datesToBeAnnounced: doc.datesToBeAnnounced, state: doc.state },
      notice: doc.notice || undefined,
      note: false,
      picture: summit.cover ?? toImage(doc.poster),
      onlineLink: goesOn ? doc.onlineLink || undefined : undefined,
      registration: registrationOf(doc, events.find(({ id }) => id === idOf(doc.event)) as Event | undefined, builtAt),
    };
  });
  const notes = notesBeside(editions).map(({ dates, name, number, theme, year }): SummitEntry => ({
    id: `note-${year}`,
    href: `/summits/${year}`,
    title: `${name} Bangladesh Economics Summit`,
    number,
    year,
    theme,
    language: "en",
    phase: "past",
    dateLabel: dates,
    venues: [],
    draft: false,
    dates: { year },
    registration: { state: "none" },
    note: true,
  }));
  return { builtAt, editions: [...editions, ...notes].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)) };
});

/** How many editions the menus name. */
const IN_MENU = 3;

/**
 * The Summits in the menus, which are part of every page. Each page asks when it
 * is built and keeps the answer until the next refresh. The answer is not shared
 * between pages: one that was read during a save would be passed on, and a page
 * built at the second refresh (`refreshWebsite`) would then keep it for a day.
 */
export const getSummitMenu = cache(async (): Promise<NavLink[]> => {
  const { docs } = await (await cms()).find({
    collection: "summits",
    depth: 0,
    limit: IN_MENU,
    select: { number: true, year: true },
    sort: "-year",
    ...published,
  });
  if (!docs.length) return summitLinks;
  // The pages that existed before the CMS stay in the menu while there is room.
  const own = docs.map(({ number, year }) => ({ name: ordinal(number ?? 0), year }));
  const shown = [...own, ...notesBeside(docs)].slice(0, IN_MENU).sort((a, b) => b.year - a.year);
  return [...shown.map(({ name, year }) => ({ label: `${name} Summit, ${year}`, href: `/summits/${year}` })), { label: "All editions", href: `/summits#${SUMMIT_ARCHIVE}` }];
});

export type SummitPerson = {
  /** The same in the list of people and wherever the person is named. */
  id: string;
  name: string;
  designation?: string;
  institution?: string;
  part?: string;
  biography?: string;
  profile?: string;
  image?: Photo;
};
export type NamedPerson = Pick<SummitPerson, "designation" | "id" | "institution" | "name"> & { role: string; detail?: string };
export type SummitSession = {
  id: string;
  title: string;
  kind?: string;
  /** "9:00 AM". The end only together with the start. */
  start?: string;
  end?: string;
  /** At the same time as another session of the day. */
  parallel: boolean;
  place?: string;
  format?: string;
  description?: string;
  people: NamedPerson[];
  onlineLink?: string;
  video?: string;
  documents: SiteDocument[];
  links: { title: string; url: string }[];
};
export type SummitCompetition = {
  id: string;
  title: string;
  kind?: string;
  topic?: string;
  description?: string;
  eligibility?: string;
  teamSize?: string;
  rules?: string;
  prizes?: string;
  registration: Registration;
  dates: { title: string; label?: string }[];
  judges: NamedPerson[];
  documents: SiteDocument[];
  results: { award: string; team?: string; names?: string; institution?: string; entry?: string; note?: string }[];
};
export type SummitPage = SummitSummary & {
  /** What the browser needs to follow the status by itself. */
  dates: SummitDates;
  /** What a postponed or cancelled Summit, or any other, tells its visitors first. */
  notice?: string;
  body: Summit["introduction"] | null;
  poster?: SiteImage;
  onlineLink?: string;
  registration: Registration;
  event?: { href: string; title: string; language: "bn" | "en" };
  people: SummitPerson[];
  programme: { dateLabel?: string; date?: string; sessions: SummitSession[] }[];
  competitions: SummitCompetition[];
  partners: { heading?: string; partners: { name: string; url?: string; logo?: Photo }[] }[];
  photographs: AlbumPhoto[];
  documents: SiteDocument[];
  recordings: { title: string; video: string }[];
  press: { title: string; outlet?: string; dateLabel?: string; url?: string }[];
  albums: AlbumSummary[];
  publications: IssueSummary[];
  seo: { title: string; description?: string; image?: SiteImage };
  preview: boolean;
  builtAt: number;
};

const dayOf = (date: string | null | undefined) => {
  const day = dhakaDay(date);
  return day && eventDayLabel(day);
};

/** What visitors can open of the linked content. Also in a preview: a Summit never publishes anything else, so a draft there would promise too much. */
async function getSummitLinks({ albums, event, publications }: Summit) {
  const payload = await cms();
  const idsOf = (list: (string | { id: string })[] | null | undefined) => (list ?? []).flatMap((item) => idOf(item) ?? []);
  const published = (ids: string[]): Where => ({ and: [{ _status: { equals: "published" } }, { id: { in: ids } }] });
  const access = { overrideAccess: false, pagination: false } as const;
  const [albumIds, issueIds, eventIds] = [idsOf(albums), idsOf(publications), idsOf(event ? [event] : [])];
  const none = { docs: [] };
  const [foundAlbums, issues, events] = await Promise.all([
    albumIds.length ? payload.find({ collection: "albums", depth: 1, select: { ...albumFields, front: true }, where: published(albumIds), ...access }) : none,
    issueIds.length ? payload.find({ collection: "publications", depth: 1, select: issueCardFields, where: published(issueIds), ...access }) : none,
    eventIds.length
      ? payload.find({
          collection: "events",
          depth: 0,
          select: { endDate: true, endTime: true, language: true, registration: true, slug: true, startDate: true, startTime: true, timeToBeAnnounced: true, title: true },
          where: published(eventIds),
          ...access,
        })
      : none,
  ]);
  // In the order of the editor.
  const sorted = <T extends { id: string }>(docs: T[], ids: string[]) => docs.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return {
    albums: sorted(foundAlbums.docs as Album[], albumIds).map((doc) => toAlbum(doc, false)),
    event: events.docs[0] as Event | undefined,
    publications: sorted(issues.docs as Publication[], issueIds).flatMap((doc) => toIssue(doc, false)),
  };
}

type Access = { draft: boolean; overrideAccess: false; user: Awaited<ReturnType<typeof previewer>> };

async function readSummit(where: Where, access: Access): Promise<SummitPage | null> {
  const { docs } = await (await cms()).find({
    collection: "summits",
    depth: 1,
    limit: 1,
    pagination: false,
    // Linked content is read below, and only when it is published. The private notes never leave the database.
    populate: { albums: { slug: true }, events: { slug: true }, publications: { slug: true } },
    select: { research: false, outline: false },
    where,
    ...access,
  });
  const doc = docs[0] as Summit | undefined;
  if (!doc) return null;
  const linked = await getSummitLinks(doc);
  const preview = access.draft;
  const builtAt = Date.now();
  const summit = toSummit(doc, builtAt, preview);
  const goesOn = !isStopped(doc.state) && (datesOf(doc)?.ends ?? 0) > builtAt;

  const people = (doc.people ?? []).flatMap(({ biography, designation, frameX, frameY, id, institution, name, part, photo, profile }): SummitPerson[] =>
    id && name
      ? [
          {
            id,
            name,
            designation: designation || undefined,
            institution: institution || undefined,
            part: part || undefined,
            biography: biography || undefined,
            profile: profile || undefined,
            image: toPortrait(photo, { frameX, frameY }, preview),
          },
        ]
      : [],
  );
  const byId = new Map(people.map((person) => [person.id, person]));
  /** Somebody who is not in the list of people is left out. A draft can be like that, a published Summit cannot. */
  const named = (list: Participant[] | null | undefined, fixed?: string): NamedPerson[] =>
    (list ?? []).flatMap(({ detail, person, role }) => {
      const found = byId.get(person ?? "");
      if (!found) return [];
      const { designation, id, institution, name } = found;
      const label = fixed ?? sessionRoles[(role ?? "speaker") as keyof typeof sessionRoles];
      // "Other" is only a choice in the editor. The page shows the role in its own words.
      return [{ id, name, designation, institution, role: role === "other" && detail ? detail : label, detail: role === "other" ? undefined : detail || undefined }];
    });

  const toSession = (session: NonNullable<Summit["sessions"]>[number] & { parallel: boolean }): SummitSession => {
    const { from, to } = slotOf(session);
    return {
      id: session.id ?? session.title,
      title: session.title || "Untitled session",
      kind: session.kind && session.kind !== "other" ? sessionKinds[session.kind] : undefined,
      start: from === undefined ? undefined : formatTime(from),
      end: from === undefined || to === undefined ? undefined : formatTime(to),
      parallel: session.parallel,
      place: session.place || undefined,
      format: session.format ? summitFormats[session.format] : undefined,
      description: session.description || undefined,
      people: named(session.participants),
      onlineLink: goesOn ? session.onlineLink || undefined : undefined,
      video: videoId(session.video),
      documents: toDocuments(session.documents, preview),
      links: (session.links ?? []).flatMap(({ title, url }) => (title && url ? [{ title, url }] : [])),
    };
  };

  const partners = new Map<string, { name: string; url?: string; logo?: Photo }[]>();
  for (const { heading, logo, name, url } of doc.partners ?? []) {
    if (!name) continue;
    const group = heading?.trim() ?? "";
    partners.set(group, [...(partners.get(group) ?? []), { name, url: url || undefined, logo: toPhoto(logo, preview) }]);
  }

  return {
    ...summit,
    dates: { year: doc.year, startDate: doc.startDate, endDate: doc.endDate, datesToBeAnnounced: doc.datesToBeAnnounced, state: doc.state },
    notice: doc.notice || undefined,
    body: doc.introduction ?? null,
    poster: toImage(doc.poster, preview),
    onlineLink: goesOn ? doc.onlineLink || undefined : undefined,
    registration: registrationOf(doc, linked.event, builtAt),
    event: linked.event && { href: `/events/${linked.event.slug}`, title: linked.event.title, language: linked.event.language ?? "en" },
    people,
    programme: programmeOf(doc.sessions ?? []).map(({ day, sessions }) => ({ date: day, dateLabel: day && eventDayLabel(day), sessions: sessions.map(toSession) })),
    competitions: (doc.competitions ?? []).map((competition) => ({
      id: competition.id ?? competition.title,
      title: competition.title || "Untitled competition",
      kind: competition.kind && competition.kind !== "other" ? competitionKinds[competition.kind] : undefined,
      topic: competition.topic || undefined,
      description: competition.description || undefined,
      eligibility: competition.eligibility || undefined,
      teamSize: competition.teamSize || undefined,
      rules: competition.rules || undefined,
      prizes: competition.prizes || undefined,
      registration: competitionRegistration(competition, doc, builtAt),
      dates: (competition.dates ?? []).flatMap(({ day, time, title }) => (title ? [{ title, label: [dayOf(day), time].filter(Boolean).join(", ") || undefined }] : [])),
      judges: named(competition.judges, sessionRoles.judge),
      documents: toDocuments(competition.documents, preview),
      results: (competition.results ?? []).flatMap(({ award, entry, institution, names, note, team }) =>
        award
          ? [{ award, entry: entry || undefined, institution: institution || undefined, names: names || undefined, note: note || undefined, team: team || undefined }]
          : [],
      ),
    })),
    partners: [...partners].map(([heading, list]) => ({ heading: heading || undefined, partners: list })),
    photographs: (doc.photographs ?? []).flatMap((photo) => toAlbumPhoto(photo, preview) ?? []),
    documents: toDocuments(doc.documents, preview),
    recordings: (doc.recordings ?? []).flatMap(({ title, video }) => {
      const id = videoId(video);
      return title && id ? [{ title, video: id }] : [];
    }),
    press: (doc.press ?? []).flatMap(({ day, outlet, title, url }) => (title ? [{ title, dateLabel: dayOf(day), outlet: outlet || undefined, url: url || undefined }] : [])),
    albums: linked.albums,
    publications: linked.publications,
    seo: {
      title: doc.seo?.title || [summit.title, summit.year].filter(Boolean).join(", "),
      description: doc.seo?.description || summit.summary,
      image: toImage(doc.seo?.image, preview) ?? summit.cover ?? toImage(doc.poster, preview),
    },
    preview,
    builtAt,
  };
}

export const getSummit = cache(async (address: string) => {
  const { where, ...access } = await scope();
  return readSummit({ ...where, slug: { equals: address } }, access);
});

/** The latest draft of any Summit, also of one without a year. For the signed-in Super Admin only. */
export const getSummitPreview = cache(async (id: string) => {
  const user = await previewer();
  return user && /^[a-f\d]{24}$/i.test(id) ? readSummit({ id: { equals: id } }, { draft: true, overrideAccess: false, user }) : null;
});

export type SummitNeighbour = Required<Pick<SummitSummary, "href" | "title" | "year">> & Pick<SummitSummary, "theme">;

/** The published editions before and after a year. Years can be missing in between. Also in a preview only what visitors can open. */
export const getSummitNeighbours = cache(async (year: number | undefined): Promise<{ earlier?: SummitNeighbour; later?: SummitNeighbour }> => {
  if (!year) return {};
  const { docs } = await (await cms()).find({
    collection: "summits",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    select: { theme: true, title: true, year: true },
    sort: "-year",
    where: { and: [{ _status: { equals: "published" } }, { year: { not_equals: year } }] },
  });
  const read = (doc: (typeof docs)[number] | undefined) => (doc ? { href: `/summits/${doc.year}`, theme: doc.theme || undefined, title: doc.title ?? "", year: doc.year } : undefined);
  return { earlier: read(docs.find((doc) => doc.year < year)), later: read(docs.findLast((doc) => doc.year > year)) };
});

export type SummitSeries = {
  lead: string;
  about?: string;
  photo?: SiteImage;
  photoCaption?: string;
  milestones: { year?: number; title: string; description?: string }[];
  seo: { title?: string; description?: string; image?: SiteImage };
  preview: boolean;
};

/** What is said about the Summit as a series, or nothing until it is published. */
export const getSummitOverview = cache(async (): Promise<SummitSeries | null> => {
  const { draft, overrideAccess, user } = await scope();
  const doc = (await (await cms()).findGlobal({ slug: "summit-overview", depth: 1, draft, overrideAccess, user })) as Partial<SummitOverview>;
  const preview = draft && Boolean(doc.updatedAt);
  if (!preview && doc._status !== "published") return null;
  const photo = toImage(doc.photo, preview);
  return {
    lead: doc.lead ?? "",
    about: doc.about || undefined,
    photo,
    photoCaption: (photo && doc.photoCaption) || undefined,
    milestones: (doc.milestones ?? [])
      .flatMap(({ description, title, year }) => (title ? [{ title, description: description || undefined, year: year ?? undefined }] : []))
      .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || 0),
    seo: { title: doc.seo?.title || undefined, description: doc.seo?.description || doc.lead || undefined, image: toImage(doc.seo?.image, preview) ?? photo },
    preview,
  };
});

// ——— Study Resources, Research and Digital Library ———

/** What the lists show. They are also searched in the browser, so nothing longer is part of them. */
export type SiteResource = {
  /** The last part of its address, unique among all resources. */
  slug: string;
  href: string;
  title: string;
  type?: ResourceType;
  summary?: string;
  subjects: ResourceSubject[];
  language?: keyof typeof contentLanguages;
  date?: string;
  year?: number;
  authors: { name: string; affiliation?: string }[];
  institution?: string;
  licence?: string;
  pdf?: SitePdf;
  link?: SiteLink;
  /** Only in the sections that have them. */
  publishedIn?: string;
  cover?: SiteImage;
  featured?: true;
  /** Only ever true in a preview. */
  draft?: true;
};

/** `rights` is only read to tell whether the licence still applies. Payload removes it for visitors. */
const resourceListFields = {
  authors: true,
  cover: true,
  featured: true,
  institution: true,
  language: true,
  licence: true,
  link: true,
  month: true,
  pdf: true,
  publishedIn: true,
  rights: true,
  section: true,
  slug: true,
  subjects: true,
  summary: true,
  title: true,
  type: true,
  year: true,
  _status: true,
} as const;

/** One entry as visitors may see it. What belongs to another section, and everything private, is not part of the result. */
function toResource(doc: Resource, preview: boolean): SiteResource[] {
  const { section, slug } = doc;
  const href = resourceAddress(doc);
  if (!isResourceSection(section) || !slug || !href) return [];
  const { pdf } = toReading(doc.pdf, null, preview);
  // Resources can also be on older websites without https, unlike everything else that is linked to.
  const address = doc.link && URL.canParse(doc.link) ? new URL(doc.link) : undefined;
  return [
    {
      slug,
      href,
      title: doc.title || "Untitled",
      type: doc.type ?? undefined,
      summary: doc.summary || undefined,
      subjects: doc.subjects ?? [],
      language: doc.language ?? undefined,
      date: issueDate({ month: doc.month, year: doc.year }),
      year: doc.year ?? undefined,
      authors: (doc.authors ?? []).flatMap(({ affiliation, name }) => (name ? [{ name, affiliation: affiliation || undefined }] : [])),
      institution: doc.institution || undefined,
      // For visitors the collection has already hidden a licence that no longer applies.
      licence: (pdf && (!preview || showsLicence(doc.rights)) && doc.licence) || undefined,
      pdf,
      link: address && /^https?:$/.test(address.protocol) ? { href: address.href, host: address.hostname.replace(/^www\./, "") } : undefined,
      publishedIn: (sectionHas(section, "publishedIn") && doc.publishedIn) || undefined,
      cover: sectionHas(section, "cover") ? toImage(doc.cover, preview) : undefined,
      featured: doc.featured ? true : undefined,
      draft: preview && doc._status !== "published" ? true : undefined,
    },
  ];
}

/** Everything in one section: by year, the latest first, and what has no year at the end. */
export const getResources = cache(async (section: ResourceSection): Promise<{ list: SiteResource[]; preview: boolean }> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "resources",
    depth: 1,
    pagination: false,
    select: resourceListFields,
    sort: ["-year", "-createdAt"],
    where: { and: [where, { section: { equals: section } }] },
    ...access,
  });
  const time = (doc: Resource) => (doc.year ? doc.year * 12 + Number(doc.month ?? 0) : 0);
  const sorted = (docs as Resource[]).sort((a, b) => time(b) - time(a));
  return { list: sorted.flatMap((doc) => toResource(doc, access.draft)), preview: access.draft };
});

export type ResearchPage = SiteResource & {
  abstract?: string;
  summit?: { href: string; title: string };
  preview: boolean;
};

/** The page of one research item. The other sections have none. */
export const getResearch = cache(async (slug: string): Promise<ResearchPage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "resources",
    depth: 1,
    limit: 1,
    pagination: false,
    select: { ...resourceListFields, abstract: true, relatedSummit: true },
    where: { and: [where, { section: { equals: "research" } }, { slug: { equals: slug } }] },
    ...access,
  });
  const doc = docs[0] as Resource | undefined;
  const [item] = doc ? toResource(doc, access.draft) : [];
  return item ? { ...item, abstract: doc?.abstract || undefined, summit: await publicSummit(doc?.relatedSummit), preview: access.draft } : null;
});

/** The Summit of a research item, if visitors can open its page. Never with a draft of it. */
async function publicSummit(related: Resource["relatedSummit"]): Promise<ResearchPage["summit"]> {
  const id = related && typeof related === "object" ? related.id : related;
  if (!id) return undefined;
  const { docs } = await (await cms()).find({
    collection: "summits",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    pagination: false,
    select: { slug: true, title: true },
    where: { and: [{ id: { equals: id } }, { _status: { equals: "published" } }] },
  });
  return docs[0]?.slug ? { href: `/summits/${docs[0].slug}`, title: docs[0].title ?? "" } : undefined;
}

/**
 * Where a resource is by now, whatever its section was when somebody noted its
 * address. An item can move to another section and back, so a redirect to it
 * must be a temporary one: browsers keep a permanent one for good.
 */
export const findResource = cache(async (slug: string): Promise<string | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "resources",
    depth: 0,
    limit: 1,
    pagination: false,
    select: { section: true, slug: true },
    where: { and: [where, { slug: { equals: slug } }] },
    ...access,
  });
  return (docs[0] && resourceAddress(docs[0])) ?? null;
});

export type ResourceIntro = { introduction: string; about?: string; portal?: string; quotation?: { text: string; by?: string } };

/** What a page says about itself, or nothing until the three introductions are published. */
export const getResourceIntro = cache(async (section: ResourceSection): Promise<ResourceIntro | null> => {
  const { draft, overrideAccess, user } = await scope();
  const doc = (await (await cms()).findGlobal({ slug: "resource-pages", depth: 0, draft, overrideAccess, user })) as Partial<ResourcePages>;
  if (!(draft && doc.updatedAt) && doc._status !== "published") return null;
  const { quotation, quotationBy } = doc.library ?? {};
  return {
    introduction: doc[section]?.introduction ?? "",
    about: doc[section]?.about || undefined,
    ...(section === "research" && { portal: doc.research?.portal || undefined }),
    ...(section === "library" && quotation && { quotation: { text: quotation, by: quotationBy || undefined } }),
  };
});

// ——— Book Archive ———

/** What the shelves show. They are also searched in the browser, so nothing longer is part of them. */
export type SiteBook = {
  slug: string;
  href: string;
  title: string;
  authors: string[];
  contributors: { name: string; role: ContributorRole }[];
  /** The main one first. */
  disciplines: Discipline[];
  language?: keyof typeof contentLanguages;
  level?: ReadingLevel;
  edition?: string;
  year?: number;
  cover?: SiteImage;
  featured?: true;
  /** Only ever true in a preview. */
  draft?: true;
};

const bookListFields = { authors: true, contributors: true, cover: true, discipline: true, edition: true, featured: true, language: true, level: true, otherDisciplines: true, slug: true, title: true, year: true, _status: true } as const;

function toBook(doc: Book, preview: boolean): SiteBook[] {
  const href = bookAddress(doc.slug);
  if (!href) return [];
  return [
    {
      slug: doc.slug,
      href,
      title: doc.title || "Untitled",
      authors: (doc.authors ?? []).flatMap(({ name }) => name || []),
      contributors: (doc.contributors ?? []).flatMap(({ name, role }) => (name && role ? [{ name, role }] : [])),
      disciplines: disciplinesOf(doc),
      language: doc.language ?? undefined,
      level: doc.level ?? undefined,
      edition: doc.edition || undefined,
      year: doc.year ?? undefined,
      cover: toImage(doc.cover, preview),
      featured: doc.featured ? true : undefined,
      draft: preview && doc._status !== "published" ? true : undefined,
    },
  ];
}

const shelfName = ({ title }: SiteBook) => title.replace(/^(the|an?)\s+/i, "");
/** As on a shelf: by title, without "The" and "A". Editions of one book stand together, the latest first. */
const onShelf = (a: SiteBook, b: SiteBook) => shelfName(a).localeCompare(shelfName(b), ["en", "bn"], { numeric: true, sensitivity: "base" }) || (b.year ?? 0) - (a.year ?? 0);

/** Every book in the archive. */
export const getBooks = cache(async (): Promise<{ books: SiteBook[]; preview: boolean }> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({ collection: "books", depth: 1, pagination: false, select: bookListFields, where, ...access });
  return { books: (docs as Book[]).flatMap((doc) => toBook(doc, access.draft)).sort(onShelf), preview: access.draft };
});

export type BookPlace = { name: string; kind: PlaceKind; link?: string; note?: string };
export type BookPage = SiteBook & {
  synopsis?: string;
  synopsisBy?: string;
  publisher?: string;
  isbn?: string;
  places: BookPlace[];
  /** Left out once it is too old. `ends` lets the browser hide it on a page that was built before. */
  price?: { label: string; checked: string; ends: number };
  preview: boolean;
};

export const getBook = cache(async (slug: string): Promise<BookPage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "books",
    depth: 1,
    limit: 1,
    pagination: false,
    select: { ...bookListFields, isbn: true, places: true, priceChecked: true, priceFrom: true, priceTo: true, publisher: true, synopsis: true, synopsisBy: true },
    where: { and: [where, { slug: { equals: slug } }] },
    ...access,
  });
  const doc = docs[0] as Book | undefined;
  const [book] = doc ? toBook(doc, access.draft) : [];
  if (!doc || !book) return null;
  const label = priceLabel(doc.priceFrom, doc.priceTo);
  const ends = priceEnds(doc.priceChecked);
  return {
    ...book,
    synopsis: doc.synopsis || undefined,
    synopsisBy: doc.synopsisBy || undefined,
    publisher: doc.publisher || undefined,
    isbn: doc.isbn || undefined,
    places: (doc.places ?? []).flatMap(({ kind, link, name, note }) =>
      name && kind ? [{ name, kind, note: note || undefined, link: link && URL.canParse(link) && /^https?:$/.test(new URL(link).protocol) ? new URL(link).href : undefined }] : [],
    ),
    // The collection hides an old price from visitors already. A preview shows what they would see.
    price: label && ends && priceShows(doc.priceChecked) ? { label, checked: eventDayLabel(dhakaDay(doc.priceChecked)!), ends } : undefined,
    preview: access.draft,
  };
});

export type BookIntro = { introduction: string; about?: string; disciplines: Partial<Record<Discipline, string>> };

/** What the archive says about itself, or nothing until that is published. */
export const getBookIntro = cache(async (): Promise<BookIntro | null> => {
  const { draft, overrideAccess, user } = await scope();
  const doc = (await (await cms()).findGlobal({ slug: "book-archive", depth: 0, draft, overrideAccess, user })) as Partial<BookArchive>;
  if (!(draft && doc.updatedAt) && doc._status !== "published") return null;
  const texts = (doc.disciplines ?? {}) as Record<string, string | null | undefined>;
  return {
    introduction: doc.introduction ?? "",
    about: doc.about || undefined,
    disciplines: Object.fromEntries(disciplineKeys.flatMap((key) => (texts[key.replace("-", "_")] ? [[key, texts[key.replace("-", "_")]]] : []))),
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
  updatedAt: string;
};

const FIRST = 3;

/**
 * The Hall of Fame, the latest first: published committees whose term is not
 * later than that of the current one. A committee published before it takes
 * office is therefore not history yet, and the access rule leaves it out. Published content only, also in a preview.
 */
export const getArchive = cache(async (): Promise<{ current: { id: string; address: string; updatedAt: string } | null; former: ArchivedCommittee[] }> => {
  const [{ docs }, currentId] = await Promise.all([
    (await cms()).find({
      collection: "committees",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      select: { endYear: true, members: { name: true, position: true }, slug: true, startYear: true, title: true, updatedAt: true },
      sort: "createdAt",
      where: { _status: { equals: "published" } },
    }),
    currentCommitteeId(),
  ]);
  const committees = docs as Committee[];
  const current = committees.find((doc) => doc.id === currentId);
  if (!current) return { current: null, former: [] };

  return {
    current: { id: current.id, address: current.slug ?? "", updatedAt: current.updatedAt },
    former: committees
      .filter((doc) => doc.id !== currentId && doc.slug && compareTerms(doc, current) <= 0)
      .sort((a, b) => compareTerms(b, a))
      .map((doc) => ({
        id: doc.id,
        address: doc.slug!,
        title: nameOf(doc),
        size: doc.members?.length ?? 0,
        first: (doc.members ?? []).slice(0, FIRST).map(({ name, position }) => ({ name: name ?? "", position: position || undefined })),
        updatedAt: doc.updatedAt,
      })),
  };
});

// ——— About and Fairwork ———

export type AboutPhoto = SiteImage & { caption?: string };
export type AboutPerson = SiteMember & { biography?: string };
export type AboutHighlight = { title: string; description?: string };

export type AboutPage = {
  lead: string;
  photo?: AboutPhoto;
  introduction?: string;
  history?: string;
  historyPhoto?: AboutPhoto;
  vision?: string;
  mission: string[];
  objectives: { title: string; description?: string }[];
  activities: { title: string; description?: string }[];
  activitiesPhoto?: AboutPhoto;
  people: AboutPerson[];
  /** The earliest year first, and what has no year last. */
  highlights: { year?: number; items: AboutHighlight[] }[];
  figures: { value: string; label: string }[];
  figuresAsOf?: string;
  credentials: string[];
  networks: { title: string; description?: string; url?: string }[];
  seo: { title?: string; description?: string; image?: SiteImage };
};

type Titled = { description?: string | null; title?: string | null };
/** Drafts may have rows that are still empty. */
const toTitled = (list: Titled[] | null | undefined) =>
  (list ?? []).flatMap(({ description, title }) => (title ? [{ title, description: description || undefined }] : []));
const toTexts = (list: { text?: string | null }[] | null | undefined) => (list ?? []).flatMap(({ text }) => (text ? [text] : []));

function byYear(list: About["highlights"]): AboutPage["highlights"] {
  const years = new Map<number | undefined, AboutHighlight[]>();
  for (const { description, title, year } of list ?? []) {
    if (!title) continue;
    const key = year ?? undefined;
    years.set(key, [...(years.get(key) ?? []), { title, description: description || undefined }]);
  }
  return [...years].map(([year, items]) => ({ year, items })).sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || 0);
}

/** The About page, or nothing until it is published. */
export const getAbout = cache(async (): Promise<AboutPage | null> => {
  const { draft, overrideAccess, user } = await scope();
  const doc = (await (await cms()).findGlobal({ slug: "about", depth: 1, draft, overrideAccess, user })) as Partial<About>;
  const preview = draft && Boolean(doc.updatedAt);
  if (!preview && doc._status !== "published") return null;

  const toAboutPhoto = (media: Linked, caption: string | null | undefined): AboutPhoto | undefined => {
    const image = toImage(media, preview);
    return image && { ...image, caption: caption || undefined };
  };
  const photo = toAboutPhoto(doc.photo, doc.photoCaption);
  return {
    lead: doc.lead ?? "",
    photo,
    introduction: doc.introduction || undefined,
    history: doc.history || undefined,
    historyPhoto: toAboutPhoto(doc.historyPhoto, doc.historyPhotoCaption),
    vision: doc.vision || undefined,
    mission: toTexts(doc.mission),
    objectives: toTitled(doc.objectives),
    activities: toTitled(doc.activities),
    activitiesPhoto: toAboutPhoto(doc.activitiesPhoto, doc.activitiesPhotoCaption),
    people: (doc.people ?? []).map(({ biography, frameX, frameY, name, photo, position, profile }) => ({
      name: name || "Unnamed person",
      position: position || undefined,
      biography: biography || undefined,
      profile: profile || undefined,
      image: toPortrait(photo, { frameX, frameY }, preview),
    })),
    highlights: byYear(doc.highlights),
    figures: (doc.figures ?? []).flatMap(({ label, value }) => (label && value ? [{ label, value }] : [])),
    figuresAsOf: doc.figuresAsOf ? dayLabel(doc.figuresAsOf) : undefined,
    credentials: toTexts(doc.credentials),
    networks: (doc.networks ?? []).flatMap(({ description, title, url }) =>
      title ? [{ title, description: description || undefined, url: url || undefined }] : [],
    ),
    seo: {
      title: doc.seo?.title || undefined,
      description: doc.seo?.description || doc.lead || undefined,
      image: toImage(doc.seo?.image, preview) ?? photo,
    },
  };
});

export type FairworkPage = {
  introduction: string;
  pledge: string;
  background: FairworkPledge["background"] | null;
  pledgedOn?: string;
  /** The day on which the Center last confirmed that it takes part. Without one, the pledge is shown as a record of the past. */
  confirmedOn?: string;
  logo?: SiteImage;
  link?: string;
  seo: { title?: string; description?: string; image?: SiteImage };
  preview: boolean;
};

/** The Fairwork Pledge, or nothing until it is published and once it is withdrawn. */
export const getFairworkPledge = cache(async (): Promise<FairworkPage | null> => {
  const { draft, overrideAccess, user } = await scope();
  const doc = (await (await cms()).findGlobal({ slug: "fairwork-pledge", depth: 2, draft, overrideAccess, user })) as Partial<FairworkPledge>;
  const preview = draft && Boolean(doc.updatedAt);
  if (!preview && doc._status !== "published") return null;
  return {
    introduction: doc.introduction ?? "",
    pledge: doc.pledge ?? "",
    background: doc.background ?? null,
    pledgedOn: doc.pledgedOn || undefined,
    confirmedOn: doc.participation === "confirmed" && doc.confirmedOn ? dayLabel(doc.confirmedOn) : undefined,
    logo: toImage(doc.logo, preview),
    link: doc.link || undefined,
    seo: {
      title: doc.seo?.title || undefined,
      description: doc.seo?.description || doc.introduction || undefined,
      image: toImage(doc.seo?.image, preview),
    },
    preview,
  };
});

// ——— ESC Blog ———

/** Sent to the browser, so only what the lists show. */
export type ArticleSummary = {
  slug: string;
  title: string;
  language: "bn" | "en";
  summary: string;
  /** The Dhaka day of publication: "2021-08-08". */
  date: string;
  authors: string[];
  topic?: BlogTopic;
  /** The time it takes to read. 0 only in the preview of a draft without text. */
  minutes: number;
  image?: Photo;
  /** Only ever true in a preview. */
  draft?: true;
};

const articleFields = {
  title: true,
  slug: true,
  language: true,
  summary: true,
  publicationDate: true,
  authors: { name: true },
  topic: true,
  readingMinutes: true,
  featuredImage: true,
  featured: true,
  _status: true,
} as const;

function toArticle(doc: BlogArticle, preview: boolean): ArticleSummary {
  return {
    slug: doc.slug,
    title: doc.title || "Untitled article",
    language: doc.language ?? "en",
    summary: doc.summary ?? "",
    date: day(doc.publicationDate ?? doc.createdAt),
    authors: (doc.authors ?? []).flatMap(({ name }) => name || []),
    topic: doc.topic ?? undefined,
    minutes: doc.readingMinutes ?? 0,
    image: toPhoto(doc.featuredImage, preview),
    ...(preview && doc._status !== "published" && { draft: true }),
  };
}

/**
 * Every article without its text, the latest first, and which one leads: the
 * latest of those marked in the CMS, or else the latest of all. In a preview,
 * the lead is worked out from the drafts too, as publishing them would.
 */
export const getArticles = cache(async (): Promise<{ articles: ArticleSummary[]; lead?: { slug: string; chosen: boolean }; preview: boolean }> => {
  const access = await scope();
  const { docs } = await (await cms()).find({
    collection: "blog",
    depth: 1,
    pagination: false,
    select: articleFields,
    sort: ["-publicationDate", "-createdAt"],
    ...access,
  });
  const list = docs as BlogArticle[];
  const chosen = list.find((doc) => doc.featured);
  const lead = chosen ?? list[0];
  return {
    articles: list.map((doc) => toArticle(doc, access.draft)),
    lead: lead && { slug: lead.slug, chosen: Boolean(chosen) },
    preview: access.draft,
  };
});

export type ArticleAuthor = SiteMember & { biography?: string };

export type ArticlePage = Omit<ArticleSummary, "authors" | "image"> & {
  writers: ArticleAuthor[];
  /** Their names only. */
  authors: string[];
  photo?: AboutPhoto;
  body: BlogArticle["body"] | null;
  references: { text?: string; url?: string }[];
  documents: SiteDocument[];
  seo: { title: string; description: string; image?: SiteImage };
  preview: boolean;
};

export const getArticle = cache(async (slug: string): Promise<ArticlePage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "blog",
    depth: 2,
    limit: 1,
    pagination: false,
    ...access,
    where: { ...where, slug: { equals: slug } },
  });
  const doc = docs[0];
  if (!doc) return null;

  const article = toArticle(doc, access.draft);
  const photo = toImage(doc.featuredImage, access.draft);
  return {
    ...article,
    writers: (doc.authors ?? []).map(({ biography, frameX, frameY, name, photo: portrait, position, profile }) => ({
      name: name || "Unnamed author",
      position: position || undefined,
      biography: biography || undefined,
      profile: profile || undefined,
      image: toPortrait(portrait, { frameX, frameY }, access.draft),
    })),
    photo: photo && { ...photo, caption: doc.featuredCaption || undefined },
    body: doc.body ?? null,
    references: (doc.references ?? []).map(({ text, url }) => ({ text: text || undefined, url: url || undefined })),
    documents: toDocuments(doc.attachments, access.draft),
    seo: {
      title: doc.seo?.title || article.title,
      description: doc.seo?.description || article.summary,
      image: toImage(doc.seo?.image, access.draft) ?? photo ?? (await getSiteSettings()).shareImage,
    },
    preview: access.draft,
  };
});

const MORE = 3;
/** What to read next: by the same authors, on the same topic or in the same language, in this order of weight, and then the nearest in time. */
export async function getMoreArticles({ authors, date, language, slug, topic }: ArticlePage) {
  const { articles } = await getArticles();
  const score = (other: ArticleSummary) =>
    (other.authors.some((name) => authors.includes(name)) ? 4 : 0) + (topic && other.topic === topic ? 2 : 0) + (other.language === language ? 1 : 0);
  const distance = (other: ArticleSummary) => Math.abs(Date.parse(other.date) - Date.parse(date));
  return articles
    .filter((other) => other.slug !== slug && !other.draft)
    .sort((a, b) => score(b) - score(a) || distance(a) - distance(b))
    .slice(0, MORE);
}

// ——— Monthly Digest ———

/** Sent to the browser, so only what the archive shows. */
export type EditionSummary = {
  slug: string;
  title: string;
  /** Its title is not just its month. */
  named: boolean;
  year: number;
  month: number;
  edition: EditionKey;
  language: "bn" | "en" | "mixed";
  /** How the introduction begins. */
  summary?: string;
  video: boolean;
  /** The size of the PDF, which can be empty. */
  pdf?: string;
  /** The website on which it can be read. */
  link?: string;
  /** How many written articles it has. */
  articles: number;
  /** Only ever true in a preview. */
  draft?: true;
};

const editionFields = {
  title: true,
  customTitle: true,
  slug: true,
  year: true,
  month: true,
  edition: true,
  language: true,
  summary: true,
  video: true,
  pdf: true,
  readingLink: true,
  articles: { title: true },
  _status: true,
} as const;

const BEGINNING = 180;
/** The first words of a text, ending at a word. */
const beginningOf = (text: string) => (text.length > BEGINNING ? `${text.slice(0, BEGINNING).replace(/\s+\S*$/, "")} …` : text);

/** Drafts without a month or a year have no place on the website, so they are left out. */
function toEdition(doc: DigestEdition, preview: boolean): EditionSummary[] {
  const { edition, language, month, year } = doc;
  if (!year || !isMonth(month) || !isEdition(edition) || !doc.slug) return [];
  const { link, pdf } = toReading(doc.pdf, doc.readingLink, preview);
  return [
    {
      slug: doc.slug,
      title: editionTitle(doc)!,
      named: Boolean(doc.customTitle),
      year,
      month: Number(month),
      edition,
      language: language ?? "en",
      summary: doc.summary ? beginningOf(doc.summary.replace(/\s+/g, " ")) : undefined,
      video: Boolean(videoId(doc.video)),
      pdf: pdf?.size,
      link: link?.host,
      articles: (doc.articles ?? []).length,
      ...(preview && doc._status !== "published" && { draft: true }),
    },
  ];
}

const byMonth = (a: EditionSummary, b: EditionSummary) => b.year - a.year || b.month - a.month || editionKeys.indexOf(a.edition) - editionKeys.indexOf(b.edition);

/** Every edition without its texts, the latest month first. */
export const getEditions = cache(async (): Promise<{ editions: EditionSummary[]; preview: boolean }> => {
  const access = await scope();
  const { docs } = await (await cms()).find({ collection: "monthly-digest", depth: 1, pagination: false, select: editionFields, sort: "-slug", ...access });
  return { editions: docs.flatMap((doc) => toEdition(doc as DigestEdition, access.draft)).sort(byMonth), preview: access.draft };
});

export type DigestArticle = {
  /** Stays the same when the article moves within the edition or gets another title, so that links to it keep working. */
  anchor: string;
  title: string;
  authors?: string;
  language?: "bn" | "en";
  summary?: string;
  minutes: number;
  body: BlogArticle["body"] | null;
  references: { text?: string; url?: string }[];
  preview: boolean;
};

export type EditionPage = Omit<EditionSummary, "articles" | "link" | "pdf" | "summary" | "video"> & {
  /** The whole introduction. */
  summary?: string;
  /** "Bangladesh edition", for the special ones. */
  about?: string;
  /** The Dhaka day on which it first appeared, if that is known. */
  publishedOn?: string;
  cover?: SiteImage;
  video?: string;
  pdf?: SitePdf;
  link?: SiteLink;
  articles: DigestArticle[];
  credits: { role?: string; names: string }[];
  references: { text?: string; url?: string }[];
  seo: { title: string; description?: string; image?: SiteImage; authors: string[]; contributors: string[] };
  preview: boolean;
};

const toReferences = (list: DigestEdition["references"]) => (list ?? []).map(({ text, url }) => ({ text: text || undefined, url: url || undefined }));

export const getEdition = cache(async (slug: string): Promise<EditionPage | null> => {
  const { where, ...access } = await scope();
  const { docs } = await (await cms()).find({
    collection: "monthly-digest",
    depth: 2,
    limit: 1,
    pagination: false,
    ...access,
    where: { ...where, slug: { equals: slug } },
  });
  const doc = docs[0];
  const [edition] = doc ? toEdition(doc, access.draft) : [];
  if (!edition) return null;
  const { language } = edition;
  const cover = toImage(doc.cover, access.draft);
  const credits = (doc.credits ?? []).flatMap(({ names, role }) => (names ? [{ names, role: role || undefined }] : []));
  const articles = (doc.articles ?? []).map((article, i): DigestArticle => ({
    anchor: `article-${article.id ?? i + 1}`,
    title: article.title || "Untitled article",
    authors: article.authors || undefined,
    language: article.language ?? (language === "mixed" ? undefined : language),
    summary: article.summary || undefined,
    minutes: readingMinutes(article.body),
    body: article.body ?? null,
    references: toReferences(article.references),
    preview: access.draft,
  }));
  const { month, named, title, year } = edition;
  const unique = (names: string[]) => [...new Set(names)];
  return {
    slug: edition.slug,
    title,
    named,
    year,
    month,
    edition: edition.edition,
    language,
    draft: edition.draft,
    summary: doc.summary || undefined,
    about: edition.edition === "general" ? undefined : `${digestEditions[edition.edition].label} edition`,
    publishedOn: doc.publishedOn ? day(doc.publishedOn) : undefined,
    cover,
    video: videoId(doc.video),
    ...toReading(doc.pdf, doc.readingLink, access.draft),
    articles,
    credits,
    references: toReferences(doc.references),
    seo: {
      title: doc.seo?.title || title,
      description: doc.seo?.description || (doc.summary && beginningOf(doc.summary.replace(/\s+/g, " "))) || editionDescription(doc),
      image: toImage(doc.seo?.image, access.draft) ?? cover ?? (await getSiteSettings()).shareImage,
      authors: unique(articles.flatMap(({ authors }) => namesIn(authors))),
      contributors: unique(credits.flatMap(({ names }) => namesIn(names))),
    },
    preview: access.draft,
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
