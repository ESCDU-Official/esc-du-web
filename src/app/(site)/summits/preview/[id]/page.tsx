import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SummitEdition } from "@/components/summits/edition";
import { SummitOverview } from "@/components/summits/overview";
import { getSummitOverview, getSummitPreview, getSummits, isPreview } from "@/lib/cms/queries";

export const metadata: Metadata = { title: "Summit preview", robots: { index: false } };

// Only for the signed-in Super Admin, so it is never stored.
export const dynamic = "force-dynamic";

/*
 * What the editor's Preview button opens: an edition, or the page about all of
 * them, exactly as visitors will see it, with the last saved draft. The editions
 * around the draft of the Overview are those that visitors can open.
 */
export default async function SummitPreview({ params }: PageProps<"/summits/preview/[id]">) {
  if (!(await isPreview())) notFound();
  const { id } = await params;
  if (id === "overview") {
    const series = await getSummitOverview();
    if (!series) notFound();
    return <SummitOverview {...await getSummits()} series={series} />;
  }
  const summit = await getSummitPreview(id);
  if (!summit) notFound();
  return <SummitEdition summit={summit} />;
}
