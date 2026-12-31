import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourcePagesPreview, ResourcePreview } from "@/components/resources/preview";
import { getResourcePages, getResourcePreview, isPreview } from "@/lib/cms/queries";

export const metadata: Metadata = { title: "Resource preview", robots: { index: false } };

// Only for the signed-in Super Admin, so it is never stored.
export const dynamic = "force-dynamic";

/* What the editor's Preview button opens: one resource, or the introductions of the three pages, as last saved. */
export default async function Preview({ params }: PageProps<"/resources/preview/[id]">) {
  if (!(await isPreview())) notFound();
  const { id } = await params;
  if (id === "pages") {
    const pages = await getResourcePages();
    return <ResourcePagesPreview pages={pages ?? []} />;
  }
  const resource = await getResourcePreview(id);
  if (!resource) notFound();
  return <ResourcePreview resource={resource} />;
}
