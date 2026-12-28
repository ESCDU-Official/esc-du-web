import { cookies, draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { HOMEPAGE_COMMITTEE_COOKIE, HOMEPAGE_ISSUE_COOKIE } from "@/cms/preview-url";

/** POST only, so that a link or a prefetch cannot end a preview by accident. */
export async function POST(request: Request) {
  (await draftMode()).disable();
  const jar = await cookies();
  for (const name of [HOMEPAGE_COMMITTEE_COOKIE, HOMEPAGE_ISSUE_COOKIE]) jar.delete(name);
  const from = String((await request.formData()).get("from") ?? "");
  // Only ever return to a page of this website.
  const own = /^\/(?![/\\])/.test(from) ? from : "/";
  // The preview pages of a committee and of a Summit do not exist outside a preview.
  const path = own.replace(/^\/(executive-committee|summits)\/preview\/.*$/, "/$1");
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}
