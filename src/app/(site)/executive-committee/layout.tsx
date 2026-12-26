import { banglaFonts } from "@/lib/bangla-fonts";

export default function ExecutiveCommitteeLayout({ children }: LayoutProps<"/executive-committee">) {
  return <div className={banglaFonts}>{children}</div>;
}
