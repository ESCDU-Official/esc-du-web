import { banglaFonts } from "@/lib/bangla-fonts";

export default function BookArchiveLayout({ children }: LayoutProps<"/book-archive">) {
  return <div className={banglaFonts}>{children}</div>;
}
