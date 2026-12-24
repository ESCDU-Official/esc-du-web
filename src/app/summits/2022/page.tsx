import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.summit2022;

export const metadata: Metadata = {
  title: "4th Bangladesh Economics Summit, 2022",
  description: intro.description,
};

export default function Summit2022Page() {
  return <PagePlaceholder {...intro} back={{ label: "All summits", href: "/summits" }} />;
}
