import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommitteePage } from "@/components/committee/committee-page";
import { getArchive, getCommittee, isPreview } from "@/lib/cms/queries";

export const metadata: Metadata = { title: "Committee preview", robots: { index: false } };

// Only for the signed-in Super Admin, so it is never stored.
export const dynamic = "force-dynamic";

/** What the editor's Preview button opens: any committee, wherever the website will show it. */
export default async function CommitteePreview({ params }: PageProps<"/executive-committee/preview/[id]">) {
  const { id } = await params;
  const committee = (await isPreview()) ? await getCommittee(id, true) : null;
  if (!committee) notFound();
  const { former } = await getArchive();
  return (
    <CommitteePage
      archive={former.some((session) => session.id === id)}
      committee={committee}
      eyebrow="Preview"
      back={{ label: "To the Executive Committee page", href: "/executive-committee" }}
    />
  );
}
