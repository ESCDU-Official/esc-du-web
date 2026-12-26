import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getPayload } from "payload";
import config from "@payload-config";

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

  if (type === "homepage" || type === "homepage-events") {
    page = "/";
  } else if (type === "site-settings") {
    page = "/contact";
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
  redirect(page);
}
