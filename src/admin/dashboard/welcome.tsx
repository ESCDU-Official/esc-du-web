import { Link } from "@payloadcms/ui";
import type { ServerProps } from "payload";
import { uploadsAllowed } from "@/cms/uploads";
import { site } from "@/content/site";

const TZ = "Asia/Dhaka";

function greeting(now: Date) {
  const hour = Number(now.toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }));
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

export function Welcome({ payload }: ServerProps) {
  const { admin } = payload.config.routes;
  const now = new Date();
  const actions = [
    { label: "Add announcement", href: `${admin}/collections/announcements/create`, icon: "announce" },
    { label: "Add event", href: `${admin}/collections/events/create`, icon: "calendar" },
    { label: "Write article", href: `${admin}/collections/blog/create`, icon: "article" },
    uploadsAllowed("media")
      ? { label: "Upload images", href: `${admin}/collections/media/create`, icon: "upload" }
      : { label: "Open images", href: `${admin}/collections/media`, icon: "upload" },
    { label: "Edit homepage", href: `${admin}/globals/homepage`, icon: "home" },
  ];

  return (
    <header className="escdu-welcome">
      <div>
        <h1>{greeting(now)}</h1>
        <p>
          {now.toLocaleDateString("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" })}. What would you like to do on the {site.name} website?
        </p>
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
        </ul>
      </nav>
    </header>
  );
}
