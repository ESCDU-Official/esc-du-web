import { isResourceSlug } from "@/content/resources";
import { findResource } from "@/lib/cms/queries";

/*
 * Where an entry is by now. Browsers never send the part of an address after
 * "#", so a list page asks here when "#item-…" names something that it does not
 * have, because the entry has moved to another section. Kept until something is
 * published.
 */
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => [];

export async function GET(_: Request, { params }: RouteContext<"/resources/where/[slug]">) {
  const { slug } = await params;
  const href = isResourceSlug(slug) ? await findResource(slug) : null;
  return Response.json({ href }, { headers: { "X-Robots-Tag": "noindex" } });
}
