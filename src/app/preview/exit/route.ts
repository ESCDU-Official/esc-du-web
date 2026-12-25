import { draftMode } from "next/headers";
import { NextResponse } from "next/server";

/** POST only, so that a link or a prefetch cannot end a preview by accident. */
export async function POST(request: Request) {
  (await draftMode()).disable();
  const from = String((await request.formData()).get("from") ?? "");
  // Only ever return to a page of this website.
  const path = /^\/(?![/\\])/.test(from) ? from : "/";
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}
