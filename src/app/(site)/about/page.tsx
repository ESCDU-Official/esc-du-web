import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.about;

export const metadata: Metadata = {
  title: "About",
  description: intro.description,
};

export default function AboutPage() {
  return <PagePlaceholder {...intro} />;
}
