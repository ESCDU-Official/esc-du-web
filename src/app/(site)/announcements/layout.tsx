import { Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";

// Only these pages carry Bangla text. The files download only when a page shows some.
const serif = Noto_Serif_Bengali({ variable: "--font-bangla-serif", subsets: ["bengali"], preload: false });
const sans = Noto_Sans_Bengali({ variable: "--font-bangla-sans", subsets: ["bengali"], preload: false });

export default function AnnouncementsLayout({ children }: LayoutProps<"/announcements">) {
  return <div className={`${serif.variable} ${sans.variable}`}>{children}</div>;
}
