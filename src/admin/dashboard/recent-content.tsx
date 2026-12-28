import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { StatusPill } from "../status";
import { getDashboard } from "./data";
import { Empty, Panel } from "./panel";

const when = (date: string) =>
  new Date(date).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

export async function RecentContent({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { recent } = await getDashboard(req.payload, req.user);
  return (
    <Panel id="recent" title="Recently updated">
      {recent.length ? (
        <ul className="escdu-rows">
          {recent.map((entry) => (
            <li key={entry.href}>
              <Link href={entry.href} prefetch={false}>
                <strong>{entry.title}</strong>
                <span>
                  {entry.type} · <time dateTime={entry.updatedAt}>{when(entry.updatedAt)}</time>
                </span>
              </Link>
              <StatusPill status={entry.status} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Nothing here yet">Announcements, events, articles, committees, publications, Digest editions, albums, images and settings appear here once you save them.</Empty>
      )}
    </Panel>
  );
}
