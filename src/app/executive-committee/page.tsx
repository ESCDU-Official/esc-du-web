import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.executiveCommittee;

export const metadata: Metadata = {
  title: "Executive Committee",
  description: intro.description,
};

export default function ExecutiveCommitteePage() {
  return <PagePlaceholder {...intro} />;
}
