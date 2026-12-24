import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.summit2020;

export const metadata: Metadata = {
  title: "3rd Bangladesh Economics Summit, 2020",
  description: intro.description,
};

export default function Summit2020Page() {
  return <PagePlaceholder {...intro} back={{ label: "All summits", href: "/summits" }} />;
}
