import { cookies, draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { HOMEPAGE_COMMITTEE_COOKIE } from "@/cms/preview-url";

/** POST only, so that a link or a prefetch cannot end a preview by accident. */
export async function POST(request: Request) {
  (await draftMode()).disable();
  (await cookies()).delete(HOMEPAGE_COMMITTEE_COOKIE);
  const from = String((await request.formData()).get("from") ?? "");
  // Only ever return to a page of this website.
  const own = /^\/(?![/\\])/.test(from) ? from : "/";
  // A committee's preview page does not exist outside a preview.
  const path = own.startsWith("/executive-committee/preview/") ? "/executive-committee" : own;
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}
