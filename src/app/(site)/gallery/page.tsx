import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.gallery;

export const metadata: Metadata = {
  title: "Gallery",
  description: intro.description,
};

export default function GalleryPage() {
  return <PagePlaceholder {...intro} />;
}
