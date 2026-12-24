import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.contact;

export const metadata: Metadata = {
  title: "Contact",
  description: intro.description,
};

export default function ContactPage() {
  return <PagePlaceholder {...intro} />;
}
