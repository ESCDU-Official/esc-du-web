import type { Metadata } from "next";
import { DigestArchive } from "@/components/digest/archive";
import { LatestEdition } from "@/components/digest/latest-edition";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";
import { getEdition, getEditions } from "@/lib/cms/queries";

const intro = pageIntros.monthlyDigest;

export const metadata: Metadata = {
  title: "Monthly Digest",
  description: intro.description,
  // The choices are in the address, but they are all this one page.
  alternates: { canonical: "/monthly-digest" },
};

export default async function MonthlyDigestPage() {
  const { editions } = await getEditions();
  const latest = editions[0] && (await getEdition(editions[0].slug));
  // Until something is published, the page stays as it is.
  if (!latest) return <PagePlaceholder {...intro} />;

  return (
    <PagePlaceholder {...intro}>
      <DigestArchive editions={editions} latest={latest.slug}>
        <LatestEdition edition={latest} />
      </DigestArchive>
    </PagePlaceholder>
  );
}
