import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.microeconomics;

export const metadata: Metadata = {
  title: "Microeconomics | Book Archive",
  description: intro.description,
};

export default function MicroeconomicsPage() {
  return <PagePlaceholder {...intro} back={{ label: "All disciplines", href: "/book-archive" }} />;
}
