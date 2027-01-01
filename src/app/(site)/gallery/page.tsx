import type { Metadata } from "next";
import { AlbumList } from "@/components/gallery/album-list";
import { NotListed } from "@/components/layout/not-listed";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";
import { getAlbums } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const intro = pageIntros.gallery;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Gallery",
  description: intro.description,
  ...(await pageTags("/gallery")),
});

export default async function GalleryPage() {
  const albums = await getAlbums();
  return (
    <PagePlaceholder {...intro}>
      {albums.length ? (
        <AlbumList albums={albums} />
      ) : (
        <p className="mt-14 max-w-xl border-l-2 border-crimson pl-5 leading-relaxed text-charcoal/70">
          <NotListed />
          Photo albums will appear here once they are published.
        </p>
      )}
    </PagePlaceholder>
  );
}
