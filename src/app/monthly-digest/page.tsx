import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";

const intro = pageIntros.monthlyDigest;

export const metadata: Metadata = {
  title: "Monthly Digest",
  description: intro.description,
};

export default function MonthlyDigestPage() {
  return <PagePlaceholder {...intro} />;
}
