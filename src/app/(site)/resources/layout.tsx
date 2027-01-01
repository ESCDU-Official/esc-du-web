import { banglaFonts } from "@/lib/bangla-fonts";

export default function ResourcesLayout({ children }: LayoutProps<"/resources">) {
  return <div className={banglaFonts}>{children}</div>;
}
