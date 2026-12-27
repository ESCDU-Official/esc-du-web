import { banglaFonts } from "@/lib/bangla-fonts";

export default function PublicationsLayout({ children }: LayoutProps<"/publications">) {
  return <div className={banglaFonts}>{children}</div>;
}
