import type { Metadata } from "next";
import { WrongAddress } from "@/components/layout/status-page";
import SiteLayout, { generateMetadata as siteMetadata, viewport } from "./(site)/layout";

// The site and the Payload admin have separate root layouts, so Next.js needs
// this file to show unknown URLs inside the public layout, as before.
export { viewport };
export const revalidate = 86400;
export const generateMetadata = async (): Promise<Metadata> => ({ ...(await siteMetadata()), title: "Page not found | ESCDU" });

export default function GlobalNotFound() {
  return (
    <SiteLayout params={Promise.resolve({})}>
      <WrongAddress />
    </SiteLayout>
  );
}
