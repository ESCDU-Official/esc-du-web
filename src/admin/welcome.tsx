import Image from "next/image";
import { Link } from "@payloadcms/ui";
import type { ServerProps } from "payload";
import { brand, navItems, site } from "@/content/site";

const pages = navItems.filter((item) => item.href !== "/");
const NewTab = () => <span className="sr-only"> (opens in a new tab)</span>;

/**
 * Shown above Payload's own collection cards, which stay in place and pick up
 * each new collection automatically, arranged by its `admin.group`.
 */
export function Welcome({ payload, user }: ServerProps) {
  const { admin, routes } = payload.config;

  return (
    <div className="escdu-welcome">
      <header className="escdu-welcome__header">
        <div>
          <p className="escdu-welcome__eyebrow">
            {site.name}, {site.university}
          </p>
          <h1>Welcome back</h1>
          {user?.email && <p>Signed in as {user.email}</p>}
        </div>
        <Image src={brand.mark.src} alt="" width={69} height={76} />
      </header>

      <section aria-labelledby="escdu-shortcuts">
        <h2 id="escdu-shortcuts">Shortcuts</h2>
        <ul className="escdu-shortcuts">
          <li>
            <a href="/" target="_blank" rel="noopener">
              <strong>View website</strong>
              <span>Open the public site in a new tab</span>
            </a>
          </li>
          <li>
            <Link href={`${routes.admin}${admin.routes.account}`} prefetch={false}>
              <strong>Your account</strong>
              <span>Email, password and display theme</span>
            </Link>
          </li>
        </ul>
        <nav aria-label="Website pages" className="escdu-pages">
          <span>Website pages</span>
          <ul>
            {pages.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener">
                  {item.label}
                  <NewTab />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </section>
    </div>
  );
}
