import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.events;

export const metadata: Metadata = {
  title: "Events",
  description: intro.description,
};

export default function EventsPage() {
  return <PagePlaceholder {...intro} />;
}
