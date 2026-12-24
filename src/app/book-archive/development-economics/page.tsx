import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.developmentEconomics;

export const metadata: Metadata = {
  title: "Development Economics | Book Archive",
  description: intro.description,
};

export default function DevelopmentEconomicsPage() {
  return <PagePlaceholder {...intro} back={{ label: "All disciplines", href: "/book-archive" }} />;
}
