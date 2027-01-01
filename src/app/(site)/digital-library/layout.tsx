import { banglaFonts } from "@/lib/bangla-fonts";

export default function DigitalLibraryLayout({ children }: LayoutProps<"/digital-library">) {
  return <div className={banglaFonts}>{children}</div>;
}
