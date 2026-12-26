import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { HOMEPAGE_COMMITTEE_COOKIE } from "@/cms/preview-url";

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

  if (type === "homepage" || type === "homepage-events") {
    page = "/";
  } else if (type === "site-settings") {
    page = "/contact";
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
  } else if ((type === "announcements" || type === "events") && id) {
    const doc = await payload.findByID({
      collection: type,
      id,
      depth: 0,
      disableErrors: true,
      draft: true,
      overrideAccess: false,
      user,
    });
    if (doc?.slug) page = `/${type}/${doc.slug}`;
  }
  if (!page) return new Response("There is nothing to preview here.", { status: 404 });

  (await draftMode()).enable();
  // Every other preview ends the one of a committee on the homepage.
  const jar = await cookies();
  if (homepageCommittee) jar.set(HOMEPAGE_COMMITTEE_COOKIE, homepageCommittee, { httpOnly: true, path: "/", sameSite: "lax" });
  else jar.delete(HOMEPAGE_COMMITTEE_COOKIE);
  redirect(page);
}
