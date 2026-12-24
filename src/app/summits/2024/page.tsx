import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.summit2024;

export const metadata: Metadata = {
  title: "5th Bangladesh Economics Summit, 2024",
  description: intro.description,
};

export default function Summit2024Page() {
  return <PagePlaceholder {...intro} back={{ label: "All summits", href: "/summits" }} />;
}
