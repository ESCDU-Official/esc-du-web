import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.behavioralEconomics;

export const metadata: Metadata = {
  title: "Behavioral Economics | Book Archive",
  description: intro.description,
};

export default function BehavioralEconomicsPage() {
  return <PagePlaceholder {...intro} back={{ label: "All disciplines", href: "/book-archive" }} />;
}
