import { isResourceSection, resourceSections } from "@/content/resources";
import { getResources } from "@/lib/cms/queries";

// Everything published in one section, for a list that is too long for its page. Kept until
// something is published, so searching never reaches the database.
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => Object.keys(resourceSections).map((section) => ({ section }));

export async function GET(_: Request, { params }: RouteContext<"/resources/list/[section]">) {
  const { section } = await params;
  if (!isResourceSection(section)) return new Response(null, { status: 404 });
  const { list } = await getResources(section);
  return Response.json(list, { headers: { "X-Robots-Tag": "noindex" } });
}
