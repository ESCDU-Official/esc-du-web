import { cache } from "react";
import type { Payload, TypedUser } from "payload";
import { homepageSections } from "@/globals/homepage";
import type { Announcement, Homepage, Media, SiteSetting } from "@/payload-types";
import { statusOf, type Status } from "../status";

export type Entry = { title: string; type: string; status: Status; updatedAt: string; href: string };
export type Task = { title: string; detail: string; href: string };
export type Check = { label: string; help: string; done: number; total: number };

/** Everything the dashboard shows, read once per page view. All of it is counted from real content. */
export const getDashboard = cache(async (payload: Payload, user: TypedUser) => {
  const access = { depth: 0, overrideAccess: false, pagination: false, user } as const;
  const live = { _status: { equals: "published" } };
  const [announcements, liveAnnouncements, images, liveImages, settings, liveSettings, homepage, liveHomepage] = await Promise.all([
    payload.find({ collection: "announcements", ...access, draft: true, sort: "-updatedAt" }),
    payload.find({ collection: "announcements", ...access, where: live }),
    payload.find({ collection: "media", ...access, draft: true, sort: "-createdAt" }),
    payload.find({ collection: "media", ...access, where: live }),
    payload.findGlobal({ slug: "site-settings", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<SiteSetting>>,
    payload.findGlobal({ slug: "site-settings", depth: 0, overrideAccess: false, user }) as Promise<Partial<SiteSetting>>,
    payload.findGlobal({ slug: "homepage", depth: 0, draft: true, overrideAccess: false, user }) as Promise<Partial<Homepage>>,
    payload.findGlobal({ slug: "homepage", depth: 0, overrideAccess: false, user }) as Promise<Partial<Homepage>>,
  ]);

  const { admin } = payload.config.routes;
  const linkTo = (collection: string, id: string) => `${admin}/collections/${collection}/${id}`;
  const settingsHref = `${admin}/globals/site-settings`;
  const homepageHref = `${admin}/globals/homepage`;

  const liveIds = new Set([...liveAnnouncements.docs, ...liveImages.docs].map((doc) => doc.id));
  const settingsLive = liveSettings._status === "published";
  const homepageLive = liveHomepage._status === "published";

  const entries: Entry[] = [
    ...announcements.docs.map((doc) => ({
      title: doc.title || "Untitled announcement",
      type: "Announcement",
      status: statusOf(doc, liveIds.has(doc.id)),
      updatedAt: doc.updatedAt,
      href: linkTo("announcements", doc.id),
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

  return {
    images: images.docs,
    recent: entries.slice(0, 6),
    counts: {
      published: liveAnnouncements.docs.length,
      drafts: announcements.docs.filter((doc) => !liveIds.has(doc.id)).length,
      changed: entries.filter((entry) => entry.status === "Changed").length,
      images: images.docs.length,
      publicImages: liveImages.docs.length,
    },
    settings: statusOf(settings, settingsLive),
    settingsHref,
    tasks: listTasks(),
    checks: listChecks(liveAnnouncements.docs, liveImages.docs, liveSettings, settingsLive),
  };

  function listTasks(): Task[] {
    const tasks: Task[] = [];
    if (!settingsLive) {
      tasks.push({
        title: "Publish the site settings",
        detail: "The website still shows placeholder contact details.",
        href: settingsHref,
      });
    }
    const samples = Object.entries(homepageSections).flatMap(([name, label]) =>
      homepageLive && liveHomepage[name as keyof typeof homepageSections]?.enabled ? [] : [label],
    );
    if (samples.length) {
      tasks.push({ title: "Complete the homepage", detail: `Still built-in content: ${samples.join(", ")}.`, href: homepageHref });
    }
    for (const doc of announcements.docs) {
      const title = doc.title || "Untitled announcement";
      const href = linkTo("announcements", doc.id);
      const missing = missingFrom(doc);
      if (missing.length) tasks.push({ title, detail: `Before publishing, add: ${missing.join(", ")}.`, href });
      else if (liveIds.has(doc.id) && doc._status !== "published") {
        tasks.push({ title, detail: "Has changes that are not on the website yet.", href });
      }
    }
    for (const doc of images.docs) {
      if (!doc.alt?.trim()) {
        tasks.push({ title: doc.filename ?? "Image", detail: "Add alt text that describes the image.", href: linkTo("media", doc.id) });
      }
    }
    return tasks;
  }
});

/** The announcement fields that publishing requires and this draft still lacks. */
function missingFrom(doc: Announcement) {
  const needed = { title: doc.title, category: doc.category, summary: doc.summary, text: doc.body, "publication date": doc.publicationDate };
  return Object.entries(needed).flatMap(([name, value]) => (value ? [] : [name]));
}

function listChecks(announcements: Announcement[], images: Media[], settings: Partial<SiteSetting>, settingsLive: boolean): Check[] {
  const count = <T,>(list: T[], test: (item: T) => unknown) => ({ done: list.filter(test).length, total: list.length });
  const length = (text: string | null | undefined) => Array.from(text?.trim() ?? "").length;
  const checks: Check[] = [];
  if (settingsLive) {
    checks.push(
      { label: "Default search description", help: "Set in Site Settings", done: settings.seoDescription ? 1 : 0, total: 1 },
      { label: "Default sharing image", help: "Set in Site Settings", done: settings.shareImage ? 1 : 0, total: 1 },
    );
  }
  if (announcements.length) {
    checks.push(
      {
        label: "Search titles that fit",
        help: "Announcements with a title of 60 characters or fewer",
        ...count(announcements, (doc) => length(doc.seo?.title || doc.title) <= 60),
      },
      {
        label: "Search descriptions that fit",
        help: "Announcements with a description of 50 to 160 characters",
        ...count(announcements, (doc) => {
          const size = length(doc.seo?.description || doc.summary);
          return size >= 50 && size <= 160;
        }),
      },
      {
        label: "Sharing images",
        help: "Announcements with a sharing or featured image",
        ...count(announcements, (doc) => doc.seo?.image || doc.featuredImage),
      },
    );
  }
  if (images.length) {
    checks.push({ label: "Image alt text", help: "Public images with a description", ...count(images, (doc) => doc.alt?.trim()) });
  }
  return checks;
}
