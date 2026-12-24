import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.macroeconomics;

export const metadata: Metadata = {
  title: "Macroeconomics | Book Archive",
  description: intro.description,
};

export default function MacroeconomicsPage() {
  return <PagePlaceholder {...intro} back={{ label: "All disciplines", href: "/book-archive" }} />;
}
