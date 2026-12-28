import { getArticles } from "@/lib/cms/queries";

// What the lists show of every published article, for search and the archive. Kept until
// something is published, so searching never reaches the database.
export const dynamic = "force-static";
export const revalidate = 86400;

export async function GET() {
  const { articles } = await getArticles();
  return Response.json(articles, { headers: { "X-Robots-Tag": "noindex" } });
}
