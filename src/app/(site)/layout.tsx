import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { MotionProvider } from "@/components/motion/motion-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PreviewBar } from "@/components/layout/preview-bar";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { getSiteSettings, getSummitMenu, isPreview } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { isIndexed, siteUrl } from "@/lib/site-url";
import "../globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  // See "Fraunces Stand-in" in globals.css.
  adjustFontFallback: false,
  fallback: ["Fraunces Stand-in"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { seoDescription } = await getSiteSettings();
  // Each page adds its own address. Here it would be given to pages that do not exist.
  const { openGraph, twitter } = await pageTags("/");
  return {
    metadataBase: siteUrl ? new URL(siteUrl) : null,
    title: {
      default: "Economics Study Center | University of Dhaka",
      template: "%s | ESCDU",
    },
    description:
      seoDescription ??
      "The Economics Study Center (ESCDU), Department of Economics, University of Dhaka. Established 1973. Decipher the data. Go beyond the graphs.",
    openGraph: { ...openGraph, url: undefined },
    twitter,
    ...((!isIndexed || (await isPreview())) && { robots: { index: false, follow: false } }),
  };
}

export const viewport: Viewport = {
  themeColor: "#175B3A",
};

// Pages are static and refresh when content is published. The daily refresh keeps the
// footer year, passed deadlines and expired pins current.
export const revalidate = 86400;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const summits = await getSummitMenu();
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-dvh">
        <MotionProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-ivory"
          >
            Skip to content
          </a>
          <Navbar summits={summits} />
          <main id="main">{children}</main>
          <Footer />
          <SmoothScroll />
          <PreviewBar />
        </MotionProvider>
      </body>
    </html>
  );
}
