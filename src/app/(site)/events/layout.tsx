import { banglaFonts } from "@/lib/bangla-fonts";

export default function EventsLayout({ children }: LayoutProps<"/events">) {
  return <div className={banglaFonts}>{children}</div>;
}
