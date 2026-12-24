import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.publications;

export const metadata: Metadata = {
  title: "Publications",
  description: intro.description,
};

export default function PublicationsPage() {
  return <PagePlaceholder {...intro} />;
}
