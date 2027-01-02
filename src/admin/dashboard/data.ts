import { cache } from "react";
import type { Payload, TypedUser } from "payload";
import { homepageSections } from "@/globals/homepage";
import { pageIntros } from "@/content/site";
import { dayLabel, dhakaDay } from "@/lib/event-times";
import { missingFromIssue, publicationSeries, seriesKeys } from "@/content/publications";
import { missingFromArticle } from "@/content/blog";
import { missingFromEdition } from "@/content/digest";
import { missingFromBook } from "@/content/books";
import { missingFromResource } from "@/content/resources";
import { missingFromSummit, phaseOf } from "@/content/summits";
import type { About, Album, Announcement, BookArchive, Committee, CurrentCommittee, Event, FairworkPledge, Homepage, HomepageEvent, Media, Publication, PublicationFeed, PublicationSeries, ResourcePages, SiteSetting, Summit, SummitOverview } from "@/payload-types";
import { statusOf, type Status } from "../status";

export type Entry = { title: string; type: string; status: Status; updatedAt: string; href: string };
export type Task = { title: string; detail: string; href: string };
export type Check = { label: string; help: string; done: number; total: number };

/** Leaves the long descriptions in the database. */
const eventFields = {
  title: true,
  category: true,
  summary: true,
  featuredImage: true,
  startDate: true,
  startTime: true,
  startsAt: true,
  endsAt: true,
  timeToBeAnnounced: true,
  venue: true,
  onlineLink: true,
  registration: true,
  seo: true,
  firstPublishedAt: true,
  updatedAt: true,
  _status: true,
} as const;

const committeeFields = { title: true, startYear: true, endYear: true, members: { name: true }, firstPublishedAt: true, updatedAt: true, _status: true } as const;

const issueFields = {
  title: true,
  series: true,
  volume: true,
  historical: true,
  year: true,
  cover: true,
  summary: true,
  pdf: true,
  readingLink: true,
  seo: true,
  updatedAt: true,
  _status: true,
} as const;

/** Leaves the texts in the database. Whether there is one shows in its reading time. */
const articleFields = {
  title: true,
  slug: true,
  summary: true,
  featuredImage: true,
  publicationDate: true,
  authors: { name: true },
  incomplete: true,
  missing: true,
  readingMinutes: true,
  seo: true,
  firstPublishedAt: true,
  updatedAt: true,
  _status: true,
} as const;

/** Leaves the articles of the Digest in the database. How many have a text is counted when they are saved. */
const editionFields = {
  title: true,
  edition: true,
  language: true,
  month: true,
  year: true,
  summary: true,
  cover: true,
  video: true,
  pdf: true,
  readingLink: true,
  written: true,
  incomplete: true,
  missing: true,
  seo: true,
  updatedAt: true,
  _status: true,
} as const;

/** Leaves everything large in the database. What it amounts to is counted when a Summit is saved, in `outline`. */
const summitFields = {
  title: true,
  slug: true,
  number: true,
  year: true,
  summary: true,
  cover: true,
  state: true,
  notice: true,
  startDate: true,
  endDate: true,
  datesToBeAnnounced: true,
  dateNote: true,
  event: true,
  registration: true,
  albums: true,
  publications: true,
  outline: true,
  seo: true,
  updatedAt: true,
  _status: true,
} as const;

const resourceFields = {
  title: true,
  slug: true,
  section: true,
  type: true,
  summary: true,
  pdf: true,
  link: true,
  rights: true,
  licence: true,
  permissionRecord: true,
  incomplete: true,
  missing: true,
  firstPublishedAt: true,
  updatedAt: true,
  _status: true,
} as const;

const bookFields = {
  title: true,
  slug: true,
  authors: true,
  contributors: true,
  discipline: true,
  synopsis: true,
  priceFrom: true,
  priceTo: true,
  priceChecked: true,
  incomplete: true,
  missing: true,
  firstPublishedAt: true,
  updatedAt: true,
  _status: true,
} as const;

/** Leaves the photographs themselves in the database. */
const albumFields = { title: true, year: true, front: true, photoCount: true, summary: true, seo: true, updatedAt: true, _status: true } as const;

/** Albums bring hundreds of images, and a full record is long. `_objectKey` decides whether there is a small copy. */
const imageFields = { filename: true, url: true, thumbnailURL: true, _objectKey: true, alt: true, width: true, height: true, filesize: true, updatedAt: true, _status: true } as const;

/** Everything the dashboard shows, read once per page view. All of it is counted from real content. */
export const getDashboard = cache(async (payload: Payload, user: TypedUser) => {
  const access = { depth: 0, overrideAccess: false, pagination: false, user } as const;
  const live = { _status: { equals: "published" } };
  const [announcements, liveAnnouncements, events, liveEvents, images, liveImages, settings, liveSettings, homepage, liveHomepage, liveFeed, committees, liveCommittees, leadership, issues, liveIssues, issueFeed, series, liveSeries, albums, liveAlbums, about, liveAbout, fairwork, liveFairwork, articles, liveArticles, editions, liveEditions, summits, liveSummits, overview, liveOverview, resources, liveResources, resourcePages, liveResourcePages, books, liveBooks, bookArchive, liveBookArchive] = await Promise.all([
    payload.find({ collection: "announcements", ...access, draft: true, sort: "-updatedAt" }),
    payload.find({ collection: "announcements", ...access, where: live }),
    payload.find({ collection: "events", ...access, draft: true, select: eventFields, sort: "-updatedAt" }),
    payload.find({ collection: "events", ...access, select: eventFields, sort: "startsAt", where: live }),
    payload.find({ collection: "media", ...access, draft: true, select: imageFields, sort: "-createdAt" }),
    payload.find({ collection: "media", ...access, select: { alt: true }, where: live }),
    payload.findGlobal({ slug: "site-settings", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<SiteSetting>>,
    payload.findGlobal({ slug: "site-settings", depth: 0, overrideAccess: false, user }) as Promise<Partial<SiteSetting>>,
    payload.findGlobal({ slug: "homepage", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<Homepage>>,
    payload.findGlobal({ slug: "homepage", depth: 0, overrideAccess: false, user }) as Promise<Partial<Homepage>>,
    payload.findGlobal({ slug: "homepage-events", depth: 0, overrideAccess: false, user }) as Promise<Partial<HomepageEvent>>,
    payload.find({ collection: "committees", ...access, draft: true, select: committeeFields, sort: "-updatedAt" }),
    payload.find({ collection: "committees", ...access, select: { title: true }, where: live }),
    payload.findGlobal({ slug: "current-committee", depth: 0, overrideAccess: false, user }) as Promise<Partial<CurrentCommittee>>,
    payload.find({ collection: "publications", ...access, draft: true, select: issueFields, sort: "-updatedAt" }),
    payload.find({ collection: "publications", ...access, select: issueFields, sort: "-volume", where: live }),
    payload.findGlobal({ slug: "publication-feed", depth: 0, overrideAccess: false, user }) as Promise<Partial<PublicationFeed>>,
    payload.findGlobal({ slug: "publication-series", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<PublicationSeries>>,
    payload.findGlobal({ slug: "publication-series", depth: 0, overrideAccess: false, user }) as Promise<Partial<PublicationSeries>>,
    payload.find({ collection: "albums", ...access, draft: true, select: albumFields, sort: "-updatedAt" }),
    payload.find({ collection: "albums", ...access, select: albumFields, sort: ["-year", "-date"], where: live }),
    payload.findGlobal({ slug: "about", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<About>>,
    payload.findGlobal({ slug: "about", depth: 0, overrideAccess: false, user }) as Promise<Partial<About>>,
    payload.findGlobal({ slug: "fairwork-pledge", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<FairworkPledge>>,
    payload.findGlobal({ slug: "fairwork-pledge", depth: 0, overrideAccess: false, user }) as Promise<Partial<FairworkPledge>>,
    payload.find({ collection: "blog", ...access, draft: true, select: articleFields, sort: "-updatedAt" }),
    payload.find({ collection: "blog", ...access, select: { title: true, summary: true, featuredImage: true, seo: true }, where: live }),
    payload.find({ collection: "monthly-digest", ...access, draft: true, select: editionFields, sort: "-updatedAt" }),
    payload.find({ collection: "monthly-digest", ...access, select: { title: true, summary: true, cover: true, seo: true }, where: live }),
    payload.find({ collection: "summits", ...access, draft: true, select: summitFields, sort: "-updatedAt" }),
    payload.find({ collection: "summits", ...access, select: summitFields, where: live }),
    payload.findGlobal({ slug: "summit-overview", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<SummitOverview>>,
    payload.findGlobal({ slug: "summit-overview", depth: 0, overrideAccess: false, user }) as Promise<Partial<SummitOverview>>,
    payload.find({ collection: "resources", ...access, draft: true, select: resourceFields, sort: "-updatedAt" }),
    payload.find({ collection: "resources", ...access, select: { title: true }, where: live }),
    payload.findGlobal({ slug: "resource-pages", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<ResourcePages>>,
    payload.findGlobal({ slug: "resource-pages", depth: 0, overrideAccess: false, user }) as Promise<Partial<ResourcePages>>,
    payload.find({ collection: "books", ...access, draft: true, select: bookFields, sort: "-updatedAt" }),
    payload.find({ collection: "books", ...access, select: { title: true }, where: live }),
    payload.findGlobal({ slug: "book-archive", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<BookArchive>>,
    payload.findGlobal({ slug: "book-archive", depth: 0, overrideAccess: false, user }) as Promise<Partial<BookArchive>>,
  ]);

  const { admin } = payload.config.routes;
  const linkTo = (collection: string, id: string) => `${admin}/collections/${collection}/${id}`;
  const settingsHref = `${admin}/globals/site-settings`;
  const seriesHref = `${admin}/globals/publication-series`;
  const aboutHref = `${admin}/globals/about`;
  const fairworkHref = `${admin}/globals/fairwork-pledge`;
  const overviewHref = `${admin}/globals/summit-overview`;
  const resourcePagesHref = `${admin}/globals/resource-pages`;
  const bookArchiveHref = `${admin}/globals/book-archive`;
  const homepageHref = `${admin}/globals/homepage`;

  const liveIds = new Set([...liveAnnouncements.docs, ...liveEvents.docs, ...liveCommittees.docs, ...liveIssues.docs, ...liveAlbums.docs, ...liveArticles.docs, ...liveEditions.docs, ...liveSummits.docs, ...liveResources.docs, ...liveBooks.docs, ...liveImages.docs].map((doc) => doc.id));
  const settingsLive = liveSettings._status === "published";
  const homepageLive = liveHomepage._status === "published";
  const aboutLive = liveAbout._status === "published";
  const fairworkLive = liveFairwork._status === "published";
  const overviewLive = liveOverview._status === "published";
  const resourcePagesLive = liveResourcePages._status === "published";
  const bookArchiveLive = liveBookArchive._status === "published";
  const feedLive = liveFeed._status === "published";

  const currentCommittee = liveCommittees.docs.find((doc) => doc.id === leadership.committee);

  const drafts = (docs: { id: string }[]) => docs.filter((doc) => !liveIds.has(doc.id)).length;
  const now = new Date().toISOString();
  /** Published events that are not over, the nearest first. */
  const upcoming = liveEvents.docs.filter((doc) => doc.endsAt && doc.endsAt > now);

  const entries: Entry[] = [
    ...announcements.docs.map((doc) => ({
      title: doc.title || "Untitled announcement",
      type: "Announcement",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("announcements", doc.id),
    })),
    ...events.docs.map((doc) => ({
      title: doc.title || "Untitled event",
      type: "Event",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("events", doc.id),
    })),
    ...summits.docs.map((doc) => ({
      title: doc.title || "Unfinished Summit",
      type: "Summit",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("summits", doc.id),
    })),
    ...resources.docs.map((doc) => ({
      title: doc.title || "Untitled resource",
      type: "Resource",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("resources", doc.id),
    })),
    ...books.docs.map((doc) => ({
      title: doc.title || "Untitled book",
      type: "Book",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("books", doc.id),
    })),
    ...articles.docs.map((doc) => ({
      title: doc.title || "Untitled article",
      type: "Blog article",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("blog", doc.id),
    })),
    ...editions.docs.map((doc) => ({
      title: doc.title || "Unfinished edition",
      type: "Monthly Digest",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("monthly-digest", doc.id),
    })),
    ...committees.docs.map((doc) => ({
      title: doc.title || "Untitled committee",
      type: "Committee",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("committees", doc.id),
    })),
    ...issues.docs.map((doc) => ({
      title: doc.title || "Unfinished issue",
      type: "Publication",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("publications", doc.id),
    })),
    ...albums.docs.map((doc) => ({
      title: doc.title || "Untitled album",
      type: "Photo album",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("albums", doc.id),
    })),
    ...images.docs.map((doc) => ({
      title: doc.filename ?? "Image",
      type: "Image",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("media", doc.id),
    })),
    ...(homepage.updatedAt
      ? [
          {
            title: "Homepage",
            type: "Page",
            status: statusOf(homepage, homepageLive),
            updatedAt: homepage.updatedAt,
            href: homepageHref,
          },
        ]
      : []),
    ...(about.updatedAt
      ? [{ title: "About ESCDU", type: "Page", status: statusOf(about, aboutLive), updatedAt: about.updatedAt, href: aboutHref }]
      : []),
    ...(fairwork.updatedAt
      ? [{ title: "Fairwork Pledge", type: "Page", status: statusOf(fairwork, fairworkLive), updatedAt: fairwork.updatedAt, href: fairworkHref }]
      : []),
    ...(overview.updatedAt
      ? [{ title: "Summit Overview", type: "Page", status: statusOf(overview, overviewLive), updatedAt: overview.updatedAt, href: overviewHref }]
      : []),
    ...(resourcePages.updatedAt
      ? [{ title: "Resource Pages", type: "Page", status: statusOf(resourcePages, resourcePagesLive), updatedAt: resourcePages.updatedAt, href: resourcePagesHref }]
      : []),
    ...(bookArchive.updatedAt
      ? [{ title: "Book Archive Page", type: "Page", status: statusOf(bookArchive, bookArchiveLive), updatedAt: bookArchive.updatedAt, href: bookArchiveHref }]
      : []),
    ...(series.updatedAt
      ? [
          {
            title: "Publication Series",
            type: "Page",
            status: statusOf(series, liveSeries._status === "published"),
            updatedAt: series.updatedAt,
            href: seriesHref,
          },
        ]
      : []),
    ...(settings.updatedAt
      ? [
          {
            title: "Site Settings",
            type: "Settings",
            status: statusOf(settings, settingsLive),
            updatedAt: settings.updatedAt,
            href: settingsHref,
          },
        ]
      : []),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const livePages = [
    ...(aboutLive ? [{ title: pageIntros.about.title, summary: liveAbout.lead ?? "", featuredImage: liveAbout.photo, seo: liveAbout.seo }] : []),
    ...(fairworkLive ? [{ title: pageIntros.fairworkPledge.title, summary: liveFairwork.introduction ?? "", featuredImage: null, seo: liveFairwork.seo }] : []),
    ...(overviewLive ? [{ title: pageIntros.summits.title, summary: liveOverview.lead ?? "", featuredImage: liveOverview.photo, seo: liveOverview.seo }] : []),
    ...liveSummits.docs.map((doc) => ({ title: doc.title ?? "", summary: doc.summary ?? "", featuredImage: doc.cover, seo: doc.seo })),
  ];

  return {
    images: images.docs,
    recent: entries.slice(0, 6),
    counts: {
      announcements: liveAnnouncements.docs.length,
      draftAnnouncements: drafts(announcements.docs),
      events: liveEvents.docs.length,
      draftEvents: drafts(events.docs),
      committees: liveCommittees.docs.length,
      draftCommittees: drafts(committees.docs),
      publications: liveIssues.docs.length,
      draftPublications: drafts(issues.docs),
      articles: liveArticles.docs.length,
      draftArticles: drafts(articles.docs),
      incompleteArticles: articles.docs.filter((doc) => doc.incomplete).length,
      editions: liveEditions.docs.length,
      draftEditions: drafts(editions.docs),
      summits: liveSummits.docs.length,
      draftSummits: drafts(summits.docs),
      resources: liveResources.docs.length,
      draftResources: drafts(resources.docs),
      books: liveBooks.docs.length,
      draftBooks: drafts(books.docs),
      albums: liveAlbums.docs.length,
      draftAlbums: drafts(albums.docs),
      albumPhotos: liveAlbums.docs.reduce((sum, doc) => sum + (doc.photoCount ?? 0), 0),
      changed: entries.filter((entry) => entry.status === "Changed").length,
      images: images.docs.length,
      publicImages: liveImages.docs.length,
    },
    nextEvent: upcoming[0] && { count: upcoming.length, starts: dayLabel(dhakaDay(upcoming[0].startDate)!) },
    currentCommittee: currentCommittee?.title,
    /** "Ceteris Paribus 7, BSDED 6" */
    latestVolumes: seriesKeys
      .flatMap((key) => {
        const latest = liveIssues.docs.find((doc) => doc.series === key);
        return latest ? [`${publicationSeries[key].short} ${latest.volume}`] : [];
      })
      .join(", "),
    settings: statusOf(settings, settingsLive),
    settingsHref,
    tasks: listTasks(),
    checks: listChecks([...livePages, ...liveAnnouncements.docs, ...liveEvents.docs, ...liveArticles.docs, ...liveIssues.docs.map((doc) => ({ ...doc, title: doc.title ?? "", summary: doc.summary ?? "", featuredImage: doc.cover })), ...liveAlbums.docs.map((doc) => ({ ...doc, summary: doc.summary ?? "", featuredImage: doc.front })), ...liveEditions.docs.map((doc) => ({ ...doc, title: doc.title ?? "", summary: doc.summary ?? "", featuredImage: doc.cover }))], liveImages.docs, liveSettings, settingsLive),
  };

  /** Does the homepage show real content here? The members, events and issues come from outside the homepage editor. */
  function isReal(section: keyof typeof homepageSections) {
    if (section === "events") return feedLive;
    if (section === "committee") return Boolean(currentCommittee);
    if (section === "publications") return Boolean(issueFeed.active);
    return homepageLive && liveHomepage[section]?.enabled;
  }

  function listTasks(): Task[] {
    const tasks: Task[] = [];
    if (!settingsLive) {
      tasks.push({
        title: "Publish the site settings",
        detail: "Until then the Contact page says that it is under development, and the website shows no email address or telephone number.",
        href: settingsHref,
      });
    }
    if (!aboutLive) {
      tasks.push({
        title: "Publish the About page",
        detail: about.updatedAt ? "There is a draft. Until it is published, “Explore ESCDU” leads to an empty page." : "“Explore ESCDU” on the homepage still leads to an empty page.",
        href: aboutHref,
      });
    }
    const samples = Object.entries(homepageSections).flatMap(([name, label]) =>
      isReal(name as keyof typeof homepageSections) ? [] : [label],
    );
    if (samples.length) {
      tasks.push({ title: "Complete the homepage", detail: `Still built-in content: ${samples.join(", ")}.`, href: homepageHref });
    }
    if (!feedLive && liveEvents.docs.length) {
      tasks.push({
        title: "Show your events on the homepage",
        detail: "The homepage still shows sample events. Switch on Homepage Events when you are ready.",
        href: `${admin}/globals/homepage-events`,
      });
    }
    if (!issueFeed.active && liveIssues.docs.length) {
      tasks.push({
        title: "Show your publications on the homepage",
        detail: "The homepage still shows sample issues. Switch in Publication Series when you are ready.",
        href: seriesHref,
      });
    }
    if (!currentCommittee && liveCommittees.docs.length) {
      tasks.push({
        title: "Choose the current committee",
        detail: "The website still shows sample members. Open the committee in office and make it current.",
        href: `${admin}/collections/committees`,
      });
    }
    if (aboutLive && about._status !== "published") {
      tasks.push({ title: "About ESCDU", detail: "Has changes that are not on the website yet.", href: aboutHref });
    } else if (aboutLive && liveAbout.figures?.length && isOverAYearAgo(liveAbout.figuresAsOf)) {
      tasks.push({ title: "Check the figures on the About page", detail: "They were last checked more than a year ago.", href: aboutHref });
    }
    if (fairworkLive && fairwork._status !== "published") {
      tasks.push({ title: "Fairwork Pledge", detail: "Has changes that are not on the website yet.", href: fairworkHref });
    } else if (fairworkLive && liveFairwork.participation === "confirmed" && isOverAYearAgo(liveFairwork.confirmedOn)) {
      tasks.push({ title: "Check the Fairwork pledge", detail: "Participation was last confirmed more than a year ago.", href: fairworkHref });
    } else if (!fairworkLive && fairwork.updatedAt && !fairwork.firstPublishedAt) {
      tasks.push({ title: "Fairwork Pledge", detail: "A draft is waiting to be checked and published.", href: fairworkHref });
    }
    if (overviewLive && overview._status !== "published") {
      tasks.push({ title: "Summit Overview", detail: "Has changes that are not on the website yet.", href: overviewHref });
    }
    if (resourcePagesLive && resourcePages._status !== "published") {
      tasks.push({ title: "Resource Pages", detail: "Has changes that are not on the website yet.", href: resourcePagesHref });
    }
    if (bookArchiveLive && bookArchive._status !== "published") {
      tasks.push({ title: "Book Archive Page", detail: "Has changes that are not on the website yet.", href: bookArchiveHref });
    }
    for (const doc of liveSummits.docs) {
      const detail = summitProblem(doc as Summit);
      if (detail) tasks.push({ title: doc.title ?? "Summit", detail, href: linkTo("summits", doc.id) });
    }
    for (const doc of upcoming) {
      const missing = [doc.timeToBeAnnounced || !doc.startTime ? "time" : "", doc.venue || doc.onlineLink ? "" : "venue"].filter(Boolean);
      const soon = new Date(doc.startsAt!).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000;
      if (soon && missing.length) {
        tasks.push({ title: doc.title, detail: `Starts within a week without a ${missing.join(" or ")}.`, href: linkTo("events", doc.id) });
      }
    }
    const written = [
      ...announcements.docs.map((doc) => ({ doc, missing: missingFrom(doc), href: linkTo("announcements", doc.id) })),
      ...events.docs.map((doc) => ({ doc, missing: missingFromEvent(doc), href: linkTo("events", doc.id) })),
      ...articles.docs
        .filter((doc) => !doc.incomplete)
        .map((doc) => ({ doc, missing: missingFromArticle({ ...doc, minutes: doc.readingMinutes }), href: linkTo("blog", doc.id) })),
      ...editions.docs
        .filter((doc) => !doc.incomplete)
        .map((doc) => ({ doc, missing: missingFromEdition(doc), href: linkTo("monthly-digest", doc.id) })),
      ...summits.docs.map((doc) => ({ doc, missing: missingFromDraft(doc as Summit), href: linkTo("summits", doc.id) })),
      ...resources.docs
        .filter((doc) => !doc.incomplete)
        .map((doc) => ({ doc, missing: missingFromResource(doc).map(({ name }) => name), href: linkTo("resources", doc.id) })),
      ...books.docs.filter((doc) => !doc.incomplete).map((doc) => ({ doc, missing: missingFromBook(doc).map(({ name }) => name), href: linkTo("books", doc.id) })),
      ...committees.docs.map((doc) => ({ doc, missing: missingFromCommittee(doc as Committee), href: linkTo("committees", doc.id) })),
      ...issues.docs.map((doc) => ({ doc, missing: missingFromIssue(doc as Publication).needed, href: linkTo("publications", doc.id) })),
      ...albums.docs.map((doc) => ({ doc, missing: missingFromAlbum(doc), href: linkTo("albums", doc.id) })),
    ];
    for (const { doc, href, missing } of written) {
      const noun = href.includes("/blog/") ? "article" : href.match(/(album|announcement|book|committee|event|publication|resource|summit)s\/[^/]+$/)?.[1];
      const title = doc.title || `Untitled ${noun ?? "item"}`;
      if (missing.length) tasks.push({ title, detail: `Before publishing, add: ${missing.join(", ")}.`, href });
      else if (liveIds.has(doc.id) && doc._status !== "published") {
        tasks.push({ title, detail: "Has changes that are not on the website yet.", href });
      }
    }
    // Old entries can wait for their lost parts for a long time, and there may be dozens.
    for (const { collection, docs, many, untitled } of [
      { collection: "blog", docs: articles.docs, many: "blog articles", untitled: "Untitled article" },
      { collection: "monthly-digest", docs: editions.docs, many: "Digest editions", untitled: "Unfinished edition" },
      { collection: "resources", docs: resources.docs, many: "resources", untitled: "Untitled resource" },
      { collection: "books", docs: books.docs, many: "books", untitled: "Untitled book" },
    ]) {
      const incomplete = docs.filter((doc) => doc.incomplete);
      if (incomplete.length > 3) {
        tasks.push({
          title: `${incomplete.length} ${many} are marked as incomplete`,
          detail: "They stay private until their missing parts are added.",
          href: `${admin}/collections/${collection}?where[or][0][and][0][incomplete][equals]=true`,
        });
      } else {
        for (const doc of incomplete) {
          tasks.push({ title: doc.title || untitled, detail: `Marked as incomplete${doc.missing ? `: ${doc.missing}` : "."}`, href: linkTo(collection, doc.id) });
        }
      }
    }
    const undescribed = images.docs.filter((doc) => !doc.alt?.trim());
    // An album can bring dozens at once, which would hide everything else.
    if (undescribed.length > 3) {
      tasks.push({
        title: `${undescribed.length} images need alt text`,
        detail: "It describes them for people who cannot see them. Photographs in an album can be described there.",
        href: `${admin}/collections/media`,
      });
    } else {
      for (const doc of undescribed) {
        tasks.push({ title: doc.filename ?? "Image", detail: "Add alt text that describes the image.", href: linkTo("media", doc.id) });
      }
    }
    return tasks;
  }

  /** A photo album or a publication of this Summit that visitors can open. */
  function hasPublicLink({ albums, publications }: Summit) {
    return [...(albums ?? []), ...(publications ?? [])].some((item) => liveIds.has(typeof item === "object" ? item.id : item));
  }

  function missingFromDraft(doc: Summit) {
    const { copied, lost } = doc.outline ?? {};
    return [
      ...missingFromSummit({ ...doc, outline: doc.outline ?? {} }, hasPublicLink(doc), Date.now()).map(({ label }) => label.toLowerCase()),
      ...(lost ? ["people for the empty names in its sessions"] : []),
      ...(copied ? ["a check of the copied people"] : []),
    ];
  }

  /** What has gone wrong with a published Summit since, without anybody changing it. */
  function summitProblem(doc: Summit) {
    const now = Date.now();
    const phase = phaseOf(doc, now);
    if (phase === "postponed" || phase === "cancelled") return undefined;
    if (doc.datesToBeAnnounced && phase === "past") return "Its year is over, but its dates are still marked as to be announced.";
    if (!doc.outline?.content && phase === "past" && !hasPublicLink(doc)) return "Visitors find nothing on its page any more, because its albums and publications are not published.";
    if (phase !== "past" && doc.registration?.source === "event") {
      const event = liveEvents.docs.find(({ id }) => id === (typeof doc.event === "object" ? doc.event?.id : doc.event));
      if (!event) return "Nobody can register, because the related event is not published.";
      if (event.registration?.type !== "link") return "Nobody can register, because the related event has no registration link.";
    }
    return undefined;
  }
});

const isOverAYearAgo = (date: string | null | undefined) => Boolean(date) && Date.now() - new Date(date!).getTime() > 365 * 24 * 60 * 60 * 1000;

/** The announcement fields that publishing requires and this draft still lacks. */
function missingFrom(doc: Announcement) {
  const needed = { title: doc.title, category: doc.category, summary: doc.summary, text: doc.body, "publication date": doc.publicationDate };
  return Object.entries(needed).flatMap(([name, value]) => (value ? [] : [name]));
}

type EventRow = Pick<Event, Extract<keyof typeof eventFields, keyof Event>>;

function missingFromEvent(doc: EventRow) {
  const needed = {
    title: doc.title,
    category: doc.category,
    summary: doc.summary,
    "start date": doc.startDate,
    "registration link": doc.registration?.type !== "link" || doc.registration.link,
  };
  return Object.entries(needed).flatMap(([name, value]) => (value ? [] : [name]));
}

function missingFromAlbum(doc: Pick<Album, "photoCount" | "title" | "year">) {
  const needed = { title: doc.title, "date or year": doc.year, photographs: doc.photoCount };
  return Object.entries(needed).flatMap(([name, value]) => (value ? [] : [name]));
}

function missingFromCommittee(doc: Committee) {
  const needed = { years: doc.startYear && doc.endYear, members: doc.members?.length, "every member’s name": (doc.members ?? []).every((member) => member.name) };
  return Object.entries(needed).flatMap(([name, value]) => (value ? [] : [name]));
}

function listChecks(pages: Pick<EventRow, "featuredImage" | "seo" | "summary" | "title">[], images: Pick<Media, "alt">[], settings: Partial<SiteSetting>, settingsLive: boolean): Check[] {
  const count = <T,>(list: T[], test: (item: T) => unknown) => ({ done: list.filter(test).length, total: list.length });
  const length = (text: string | null | undefined) => Array.from(text?.trim() ?? "").length;
  const checks: Check[] = [];
  if (settingsLive) {
    checks.push(
      { label: "Default search description", help: "Set in Site Settings", done: settings.seoDescription ? 1 : 0, total: 1 },
      { label: "Default sharing image", help: "Set in Site Settings", done: settings.shareImage ? 1 : 0, total: 1 },
    );
  }
  if (pages.length) {
    checks.push(
      {
        label: "Search titles that fit",
        help: "Pages with a title of 60 characters or fewer",
        ...count(pages, (doc) => length(doc.seo?.title || doc.title) <= 60),
      },
      {
        label: "Search descriptions that fit",
        help: "Pages with a description of 50 to 160 characters",
        ...count(pages, (doc) => {
          const size = length(doc.seo?.description || doc.summary);
          return size >= 50 && size <= 160;
        }),
      },
      {
        label: "Sharing images",
        help: "Pages with a sharing image, featured image or cover",
        ...count(pages, (doc) => doc.seo?.image || doc.featuredImage),
      },
    );
  }
  if (images.length) {
    checks.push({ label: "Image alt text", help: "Public images with a description", ...count(images, (doc) => doc.alt?.trim()) });
  }
  return checks;
}
