import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.hallOfFame;

export const metadata: Metadata = {
  title: "Hall of Fame",
  description: intro.description,
};

export default function HallOfFamePage() {
  return <PagePlaceholder {...intro} />;
}
