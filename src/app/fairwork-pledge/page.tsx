import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.fairworkPledge;

export const metadata: Metadata = {
  title: "Fairwork Pledge Supporter",
  description: intro.description,
};

export default function FairworkPledgePage() {
  return <PagePlaceholder {...intro} />;
}
