import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { getDashboard } from "./data";

export async function Overview({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { counts, currentCommittee, latestVolumes, nextEvent, settings, settingsHref } = await getDashboard(req.payload, req.user);
  const list = `${req.payload.config.routes.admin}/collections`;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const tiles = [
    {
      label: "Published announcements",
      value: counts.announcements,
      note: plural(counts.draftAnnouncements, "draft", "drafts"),
      href: `${list}/announcements`,
    },
    {
      label: "Published events",
      value: counts.events,
      note: [
        plural(counts.draftEvents, "draft", "drafts"),
        nextEvent && `${nextEvent.count} upcoming, next on ${nextEvent.starts}`,
      ].filter(Boolean).join(", "),
      href: `${list}/events`,
    },
    {
      label: "Published articles",
      value: counts.articles,
      note: [plural(counts.draftArticles, "draft", "drafts"), counts.incompleteArticles > 0 && `${counts.incompleteArticles} marked incomplete`].filter(Boolean).join(", "),
      href: `${list}/blog`,
    },
    {
      label: "Current committee",
      value: currentCommittee ?? "Not chosen",
      note: `${counts.committees} published, ${plural(counts.draftCommittees, "draft", "drafts")}`,
      href: `${list}/committees`,
    },
    {
      label: "Published volumes",
      value: counts.publications,
      note: [plural(counts.draftPublications, "draft", "drafts"), latestVolumes && `latest: ${latestVolumes}`].filter(Boolean).join(", "),
      href: `${list}/publications`,
    },
    {
      label: "Published albums",
      value: counts.albums,
      note: [plural(counts.draftAlbums, "draft", "drafts"), counts.albums > 0 && plural(counts.albumPhotos, "photograph", "photographs")].filter(Boolean).join(", "),
      href: `${list}/albums`,
    },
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
      href: "#escdu-recent",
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
