import { banglaFonts } from "@/lib/bangla-fonts";

export default function GalleryLayout({ children }: LayoutProps<"/gallery">) {
  return <div className={banglaFonts}>{children}</div>;
}
