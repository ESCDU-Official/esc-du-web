import { banglaFonts } from "@/lib/bangla-fonts";

export default function MonthlyDigestLayout({ children }: LayoutProps<"/monthly-digest">) {
  return <div className={banglaFonts}>{children}</div>;
}
