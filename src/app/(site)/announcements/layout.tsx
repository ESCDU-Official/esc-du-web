import { banglaFonts } from "@/lib/bangla-fonts";

export default function AnnouncementsLayout({ children }: LayoutProps<"/announcements">) {
  return <div className={banglaFonts}>{children}</div>;
}
