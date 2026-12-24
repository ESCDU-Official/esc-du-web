import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.research;

export const metadata: Metadata = {
  title: "Research",
  description: intro.description,
};

export default function ResearchPage() {
  return <PagePlaceholder {...intro} />;
}
