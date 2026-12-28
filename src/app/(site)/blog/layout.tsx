import { banglaFonts } from "@/lib/bangla-fonts";

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return <div className={banglaFonts}>{children}</div>;
}
