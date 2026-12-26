import { banglaFonts } from "@/lib/bangla-fonts";

export default function HallOfFameLayout({ children }: LayoutProps<"/hall-of-fame">) {
  return <div className={banglaFonts}>{children}</div>;
}
