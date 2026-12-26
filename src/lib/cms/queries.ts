import "server-only";

import { cache } from "react";
import { draftMode, headers } from "next/headers";
import { getPayload, type Where } from "payload";
import config from "@payload-config";
import { announcementCategories } from "@/content/announcements";
import { sampleHomepage } from "@/content/sample-homepage";
import { contact as fallbackContact, type HomepageContent, type Photo } from "@/content/site";
import { socialPlatforms } from "@/globals/site-settings";
import type { Announcement, Document as Pdf, Homepage, Media, SiteSetting } from "@/payload-types";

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

async function scope() {
  const user = await previewer();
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
  // The members, issues and events themselves are still samples.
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
