import { banglaFonts } from "@/lib/bangla-fonts";

export default function AboutLayout({ children }: LayoutProps<"/about">) {
  return <div className={banglaFonts}>{children}</div>;
}
