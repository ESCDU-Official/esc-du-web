import NotFound from "next/dist/client/components/builtin/not-found";
import SiteLayout, { generateMetadata, viewport } from "./(site)/layout";

// The site and the Payload admin have separate root layouts, so Next.js needs
// this file to show unknown URLs inside the public layout, as before.
export { generateMetadata, viewport };
export const revalidate = 86400;

export default function GlobalNotFound() {
  return (
    <SiteLayout params={Promise.resolve({})}>
      <NotFound />
    </SiteLayout>
  );
}
