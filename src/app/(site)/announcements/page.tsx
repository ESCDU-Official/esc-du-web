import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.announcements;

export const metadata: Metadata = {
  title: "Announcements",
  description: intro.description,
};

export default function AnnouncementsPage() {
  return <PagePlaceholder {...intro} />;
}
