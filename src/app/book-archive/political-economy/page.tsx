import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.politicalEconomy;

export const metadata: Metadata = {
  title: "Political Economy | Book Archive",
  description: intro.description,
};

export default function PoliticalEconomyPage() {
  return <PagePlaceholder {...intro} back={{ label: "All disciplines", href: "/book-archive" }} />;
}
