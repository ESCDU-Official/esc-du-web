import Image from "next/image";
import { Link } from "@payloadcms/ui";
import type { ServerProps } from "payload";
import { uploadsAllowed } from "@/cms/uploads";
import { brand, site } from "@/content/site";

const TZ = "Asia/Dhaka";

function greeting(now: Date) {
  const hour = Number(now.toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }));
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

export function Welcome({ payload, user }: ServerProps) {
  const { admin } = payload.config.routes;
  const now = new Date();
  const actions = [
    { label: "Create announcement", href: `${admin}/collections/announcements/create`, icon: "plus" },
    { label: "Create event", href: `${admin}/collections/events/create`, icon: "calendar" },
    { label: "Write article", href: `${admin}/collections/blog/create`, icon: "article" },
    uploadsAllowed("media")
      ? { label: "Upload media", href: `${admin}/collections/media/create`, icon: "upload" }
      : { label: "Open media library", href: `${admin}/collections/media`, icon: "upload" },
    { label: "Edit homepage", href: `${admin}/globals/homepage`, icon: "home" },
    { label: "Edit site settings", href: `${admin}/globals/site-settings`, icon: "settings" },
  ];

  return (
    <header className="escdu-welcome">
      <div className="escdu-welcome__top">
        <div>
          <p className="escdu-welcome__eyebrow">
            {site.name}, {site.university}
          </p>
          <h1>{greeting(now)}</h1>
          <p>
            {now.toLocaleDateString("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            {user?.email && ` · Signed in as ${user.email}`}
          </p>
        </div>
        <Image src={brand.mark.src} alt="" width={69} height={76} />
      </div>
      <nav aria-label="Quick actions">
        <ul>
          {actions.map(({ href, icon, label }) => (
            <li key={href}>
              <Link href={href} prefetch={false} data-icon={icon}>
                {label}
              </Link>
            </li>
          ))}
          <li>
            <a href="/" target="_blank" rel="noopener" data-icon="website">
              View website<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
