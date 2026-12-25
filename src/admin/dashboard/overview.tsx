import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { getDashboard } from "./data";

export async function Overview({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { counts, settings, settingsHref } = await getDashboard(req.payload, req.user);
  const list = `${req.payload.config.routes.admin}/collections`;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const tiles = [
    { label: "Published announcements", value: counts.published, note: "On the website now", href: `${list}/announcements` },
    { label: "Draft announcements", value: counts.drafts, note: "Never published, or taken offline", href: `${list}/announcements` },
    {
      label: "Images in the library",
      value: counts.images,
      note: plural(counts.publicImages, "is public", "are public"),
      href: `${list}/media`,
    },
    {
      label: "Waiting to go live",
      value: counts.changed,
      note: "Published items with draft changes",
      href: `${list}/announcements`,
    },
    {
      label: "Site settings",
      value: settings === "Draft" ? "Not published" : "Published",
      note: settings === "Changed" ? "With draft changes" : settings === "Draft" ? "The website shows placeholders" : "Up to date",
      href: settingsHref,
    },
  ];

  return (
    <section aria-labelledby="escdu-overview">
      <h2 id="escdu-overview" className="sr-only">
        Content overview
      </h2>
      <ul className="escdu-tiles">
        {tiles.map(({ href, label, note, value }) => (
          <li key={label}>
            <Link href={href} prefetch={false}>
              <span>{label}</span>
              <strong data-text={typeof value === "string" || undefined}>{value}</strong>
              <small>{note}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
