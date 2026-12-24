import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.resources;

export const metadata: Metadata = {
  title: "Resources",
  description: intro.description,
};

export default function ResourcesPage() {
  return <PagePlaceholder {...intro} />;
}
