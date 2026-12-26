import Image from "next/image";
import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { getDashboard } from "./data";
import { Empty, Panel } from "./panel";

const size = (bytes: number | null | undefined) =>
  !bytes ? "" : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export async function RecentMedia({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { images } = await getDashboard(req.payload, req.user);
  const library = `${req.payload.config.routes.admin}/collections/media`;
  return (
    <Panel id="media" title="Recent images" action={{ label: "Open library", href: library }}>
      {images.length ? (
        <ul className="escdu-images">
          {images.slice(0, 6).map((image) => (
            <li key={image.id}>
              <Link href={`${library}/${image.id}`} prefetch={false}>
                {/* Drafts are private, and the image optimizer is not signed in. */}
                {image.url && <Image src={image.thumbnailURL || image.url} alt="" width={240} height={160} unoptimized />}
                <strong>{image.filename}</strong>
                <span>{[image.width && `${image.width} × ${image.height}`, size(image.filesize)].filter(Boolean).join(" · ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="The library is empty">Images you upload appear here.</Empty>
      )}
    </Panel>
  );
}
