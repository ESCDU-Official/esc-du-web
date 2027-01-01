import "server-only";

import type { MetadataRoute } from "next";
import { getPayload, type CollectionSlug, type GlobalSlug, type Where } from "payload";
import config from "@payload-config";
import { ARCHIVE, bookAddress, disciplineKeys, disciplinesOf } from "@/content/books";
import { issueAddress, seriesKeys } from "@/content/publications";
import { resourceAddress, resourceSections } from "@/content/resources";
import { absolute } from "@/lib/site-url";
import type { Book, Publication, Resource, Summit } from "@/payload-types";
import { getArchive } from "./queries";

type Dated = { updatedAt?: string | null };

/** When the latest of them was published or corrected. */
const latest = (list: Dated[]) => list.map(({ updatedAt }) => updatedAt ?? "").sort().at(-1) || undefined;

/**
 * Every page that search engines should know: pages that always have something
 * to say, lists once they have an entry, and each published entry. A page that
 * is still under development, a draft, a former address and a choice of filters
 * are never here. One small query for each kind of content, always as a visitor.
 */
export async function getSitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config });
  const published: Where = { _status: { equals: "published" } };
  const all = async <T extends Dated>(collection: CollectionSlug, fields: string[]) =>
    (await payload.find({ collection, depth: 0, overrideAccess: false, pagination: false, select: Object.fromEntries([...fields, "updatedAt"].map((name) => [name, true])), sort: "-updatedAt", where: published })).docs as unknown as T[];
  const one = async (slug: GlobalSlug) => {
    const doc = (await payload.findGlobal({ slug, depth: 0, overrideAccess: false })) as Dated & { _status?: string };
    return doc._status === "published" ? [doc] : [];
  };
  type Named = Dated & { slug?: string | null };
  const [archive, announcements, events, albums, articles, editions, issues, summits, resources, books, about, pledge, settings, summitTexts, resourceTexts] = await Promise.all([
    getArchive(),
    all<Named>("announcements", ["slug"]),
    all<Named>("events", ["slug"]),
    all<Named>("albums", ["slug"]),
    all<Named>("blog", ["slug"]),
    all<Named>("monthly-digest", ["slug"]),
    all<Pick<Publication, "series" | "updatedAt" | "volume">>("publications", ["series", "volume"]),
    all<Pick<Summit, "updatedAt" | "year">>("summits", ["year"]),
    all<Pick<Resource, "section" | "slug" | "updatedAt">>("resources", ["section", "slug"]),
    all<Pick<Book, "discipline" | "otherDisciplines" | "slug" | "updatedAt">>("books", ["slug", "discipline", "otherDisciplines"]),
    one("about"),
    one("fairwork-pledge"),
    one("site-settings"),
    one("summit-overview"),
    one("resource-pages"),
  ]);

  const pages = new Map<string, string | undefined>([["/", undefined]]);
  const add = (path: string | undefined, updatedAt: string | null | undefined) => path && pages.set(path, updatedAt ?? undefined);
  /** A list exists for search engines once it holds something. */
  const list = (path: string, entries: Dated[]) => entries.length && add(path, latest(entries));

  list("/about", about);
  list("/executive-committee", archive.current ? [archive.current] : []);
  list("/hall-of-fame", archive.former);
  for (const { address, updatedAt } of archive.former) add(`/hall-of-fame/${address}`, updatedAt);
  list("/fairwork-pledge", pledge);
  list("/contact", settings);
  for (const [path, entries] of [["/announcements", announcements], ["/events", events], ["/gallery", albums], ["/blog", articles], ["/monthly-digest", editions]] as const) {
    list(path, entries);
    for (const { slug, updatedAt } of entries) add(slug ? `${path}/${slug}` : undefined, updatedAt);
  }
  list("/summits", [...summits, ...summitTexts]);
  for (const { updatedAt, year } of summits) add(year ? `/summits/${year}` : undefined, updatedAt);
  // These introduce the two journals, also before the first volume.
  add("/publications", latest(issues));
  for (const key of seriesKeys) add(`/publications/${key}`, latest(issues.filter(({ series }) => series === key)));
  for (const issue of issues) add(issueAddress(issue) && `/publications/${issueAddress(issue)}`, issue.updatedAt);
  const inSection = (section: string) => resources.filter((resource) => resource.section === section);
  list(resourceSections.study.path, inSection("study"));
  list(resourceSections.library.path, inSection("library"));
  // With its introduction, Research opens with the link to the portal alone.
  list(resourceSections.research.path, [...inSection("research"), ...resourceTexts]);
  for (const entry of inSection("research")) add(resourceAddress(entry), entry.updatedAt);
  list(ARCHIVE, books);
  for (const key of disciplineKeys) list(`${ARCHIVE}/${key}`, books.filter((book) => disciplinesOf(book).includes(key)));
  for (const { slug, updatedAt } of books) add(bookAddress(slug), updatedAt);

  return [...pages].flatMap(([path, lastModified]) => {
    const url = absolute(path);
    return url ? [{ url, lastModified }] : [];
  });
}
