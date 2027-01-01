import { banglaFonts } from "@/lib/bangla-fonts";

export default function ResearchLayout({ children }: LayoutProps<"/research">) {
  return <div className={banglaFonts}>{children}</div>;
}
