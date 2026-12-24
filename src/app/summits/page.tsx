import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros, summitLinks } from "@/content/site";

const intro = pageIntros.summits;

export const metadata: Metadata = {
  title: "Bangladesh Economics Summit",
  description: intro.description,
};

export default function SummitsPage() {
  return <PagePlaceholder {...intro} links={summitLinks} linksLabel="Summit editions" />;
}
