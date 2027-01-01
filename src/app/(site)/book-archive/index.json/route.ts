import { getBooks } from "@/lib/cms/queries";

// What the shelves show of every published book, for an archive that is too long for its page.
// Kept until something is published, so searching never reaches the database.
export const dynamic = "force-static";
export const revalidate = 86400;

export async function GET() {
  const { books } = await getBooks();
  return Response.json(books, { headers: { "X-Robots-Tag": "noindex" } });
}
