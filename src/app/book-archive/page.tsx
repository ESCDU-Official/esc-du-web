import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { bookLinks, pageIntros } from "@/content/site";

const intro = pageIntros.bookArchive;

export const metadata: Metadata = {
  title: "Book Archive",
  description: intro.description,
};

export default function BookArchivePage() {
  return <PagePlaceholder {...intro} links={bookLinks} linksLabel="Disciplines" />;
}
