import type { Metadata } from "next";
import { AnnouncementList } from "@/components/announcements/announcement-list";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";
import { getAnnouncements } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const intro = pageIntros.announcements;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Announcements",
  description: intro.description,
  ...(await pageTags("/announcements")),
});

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements();
  // Until something is published, the page stays as it is.
  if (!announcements.length) return <PagePlaceholder {...intro} />;

  return (
    <PagePlaceholder {...intro}>
      <AnnouncementList announcements={announcements} />
    </PagePlaceholder>
  );
}
