import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { getDashboard } from "./data";
import { Panel } from "./panel";

const number = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** How much of everything visitors can see, and what is waiting beside it. Each line leads to its list. */
export async function Overview({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { counts, currentCommittee, latestVolumes, nextEvent, settings, settingsHref } = await getDashboard(req.payload, req.user);
  const list = `${req.payload.config.routes.admin}/collections`;
  const drafts = (n: number) => n > 0 && number(n, "draft", "drafts");

  const tiles: { icon: string; label: string; value: number; notes: (string | false | undefined)[]; href: string }[] = [
    { icon: "announce", label: "Announcements", value: counts.announcements, notes: [drafts(counts.draftAnnouncements)], href: `${list}/announcements` },
    { icon: "calendar", label: "Events", value: counts.events, notes: [nextEvent && `${nextEvent.count} upcoming, next on ${nextEvent.starts}`, drafts(counts.draftEvents)], href: `${list}/events` },
    { icon: "summit", label: "Economics Summits", value: counts.summits, notes: [drafts(counts.draftSummits)], href: `${list}/summits` },
    { icon: "article", label: "Blog articles", value: counts.articles, notes: [drafts(counts.draftArticles), counts.incompleteArticles > 0 && `${counts.incompleteArticles} incomplete`], href: `${list}/blog` },
    { icon: "book", label: "Publications", value: counts.publications, notes: [latestVolumes && `Latest: ${latestVolumes}`, drafts(counts.draftPublications)], href: `${list}/publications` },
    { icon: "digest", label: "Digest editions", value: counts.editions, notes: [drafts(counts.draftEditions)], href: `${list}/monthly-digest` },
    { icon: "resources", label: "Resources", value: counts.resources, notes: [drafts(counts.draftResources)], href: `${list}/resources` },
    { icon: "shelf", label: "Books", value: counts.books, notes: [drafts(counts.draftBooks)], href: `${list}/books` },
    { icon: "people", label: "Committees", value: counts.committees, notes: [currentCommittee ? `In office: ${currentCommittee}` : "None in office yet", drafts(counts.draftCommittees)], href: `${list}/committees` },
    { icon: "album", label: "Photo albums", value: counts.albums, notes: [counts.albums > 0 && number(counts.albumPhotos, "photograph", "photographs"), drafts(counts.draftAlbums)], href: `${list}/albums` },
    { icon: "image", label: "Public images", value: counts.publicImages, notes: [`${counts.images} in the library`], href: `${list}/media` },
  ];
  const settingsState = settings === "Changed" ? "Published, with draft changes" : settings === "Draft" ? "Not published yet" : "Published";

  return (
    <Panel id="overview" title="On the website now">
      <p className="escdu-panel__lead">
        {counts.changed ? `${number(counts.changed, "published entry has changes that are", "published entries have changes that are")} not on the website yet.` : "No published entry has changes waiting."}{" "}
        Site settings: <Link href={settingsHref} prefetch={false}>{settingsState}</Link>.
      </p>
      <ul className="escdu-tiles">
        {tiles.map(({ href, icon, label, notes, value }) => (
          <li key={label}>
            <Link href={href} prefetch={false} data-icon={icon}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small>{notes.filter(Boolean).join(", ") || (value ? "No drafts" : "Nothing yet")}</small>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
