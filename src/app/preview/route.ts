import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { HOMEPAGE_COMMITTEE_COOKIE, HOMEPAGE_ISSUE_COOKIE } from "@/cms/preview-url";
import { ARCHIVE, bookAddress, isDiscipline } from "@/content/books";
import { editionAddress } from "@/content/digest";
import { issueAddress } from "@/content/publications";
import { isResourceSection, resourceAddress, resourceSections } from "@/content/resources";

/**
 * Opened by the Preview button in the admin. Turns on Next.js Draft Mode for
 * the signed-in Super Admin. The pages check the sign-in again before showing
 * a draft, so the Draft Mode cookie is worth nothing by itself.
 */
export async function GET(request: NextRequest) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: request.headers });
  if (!user) redirect(payload.config.routes.admin + payload.config.admin.routes.login);

  // The destination is built from the saved document, never from the address itself.
  const type = request.nextUrl.searchParams.get("type");
  const id = request.nextUrl.searchParams.get("id");
  let page: string | undefined;
  let homepageCommittee: string | undefined;
  let homepageIssue: string | undefined;

  if (type === "homepage" || type === "homepage-events") {
    page = "/";
  } else if (type === "site-settings") {
    page = "/contact";
  } else if (type === "about" || type === "fairwork-pledge") {
    page = `/${type}`;
  } else if (type === "committees" && id && /^[a-f\d]{24}$/i.test(id)) {
    page = `/executive-committee/preview/${id}`;
  } else if (type === "committee-on-homepage" && id && /^[a-f\d]{24}$/i.test(id)) {
    const committee = await payload.findByID({
      collection: "committees",
      id,
      depth: 0,
      disableErrors: true,
      draft: true,
      overrideAccess: false,
      select: { title: true },
      user,
    });
    if (committee) {
      page = "/#committee";
      homepageCommittee = id;
    }
  } else if (type === "summits" && id && /^[a-f\d]{24}$/i.test(id)) {
    const summit = await payload.findByID({ collection: "summits", id, depth: 0, disableErrors: true, draft: true, overrideAccess: false, select: { title: true }, user });
    if (summit) page = `/summits/preview/${id}`;
  } else if (type === "summit-overview") {
    page = "/summits/preview/overview";
  } else if (type === "resource-pages") {
    const section = request.nextUrl.searchParams.get("section");
    page = resourceSections[isResourceSection(section) ? section : "study"].path;
  } else if (type === "resources" && id && /^[a-f\d]{24}$/i.test(id)) {
    const resource = await payload.findByID({ collection: "resources", id, depth: 0, disableErrors: true, draft: true, overrideAccess: false, select: { section: true, slug: true }, user });
    page = resource ? resourceAddress(resource) : undefined;
    if (resource && !page) return new Response("Choose where it belongs, save the draft, and preview it again.", { status: 404 });
  } else if (type === "book-archive") {
    const discipline = request.nextUrl.searchParams.get("discipline");
    page = isDiscipline(discipline) ? `${ARCHIVE}/${discipline}` : ARCHIVE;
  } else if (type === "books" && id && /^[a-f\d]{24}$/i.test(id)) {
    const book = await payload.findByID({ collection: "books", id, depth: 0, disableErrors: true, draft: true, overrideAccess: false, select: { slug: true }, user });
    page = bookAddress(book?.slug);
  } else if (type === "publication-series") {
    page = "/publications";
  } else if (type === "publications-on-homepage") {
    page = "/#publications";
    homepageIssue = "feed";
  } else if ((type === "publications" || type === "publication-on-homepage") && id && /^[a-f\d]{24}$/i.test(id)) {
    const issue = await payload.findByID({
      collection: "publications",
      id,
      depth: 0,
      disableErrors: true,
      draft: true,
      overrideAccess: false,
      select: { series: true, volume: true },
      user,
    });
    const address = issue && issueAddress(issue);
    if (issue && !address) return new Response("Choose the series and the volume number, save the draft, and preview it again.", { status: 404 });
    if (address && type === "publications") page = `/publications/${address}`;
    if (address && type === "publication-on-homepage") {
      page = "/#publications";
      homepageIssue = id;
    }
  } else if (type === "monthly-digest" && id && /^[a-f\d]{24}$/i.test(id)) {
    const edition = await payload.findByID({
      collection: "monthly-digest",
      id,
      depth: 0,
      disableErrors: true,
      draft: true,
      overrideAccess: false,
      select: { edition: true, month: true, year: true },
      user,
    });
    const address = edition && editionAddress(edition);
    if (edition && !address) return new Response("Choose the month and the year, save the draft, and preview it again.", { status: 404 });
    if (address) page = `/monthly-digest/${address}`;
  } else if ((type === "albums" || type === "announcements" || type === "blog" || type === "events") && id) {
    const doc = await payload.findByID({
      collection: type,
      id,
      depth: 0,
      disableErrors: true,
      draft: true,
      overrideAccess: false,
      user,
    });
    if (doc?.slug) page = `/${type === "albums" ? "gallery" : type}/${doc.slug}`;
  }
  if (!page) return new Response("There is nothing to preview here.", { status: 404 });

  (await draftMode()).enable();
  // Every other preview ends the one of a committee or an issue on the homepage.
  const jar = await cookies();
  for (const [name, value] of [[HOMEPAGE_COMMITTEE_COOKIE, homepageCommittee], [HOMEPAGE_ISSUE_COOKIE, homepageIssue]] as const) {
    if (value) jar.set(name, value, { httpOnly: true, path: "/", sameSite: "lax" });
    else jar.delete(name);
  }
  redirect(page);
}
