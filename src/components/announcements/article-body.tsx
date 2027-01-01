import Image from "next/image";
import {
  LinkJSXConverter,
  RichText,
  type JSXConvertersFunction,
} from "@payloadcms/richtext-lexical/react";
import { toImage, type AnnouncementPage, type EventPage, type FairworkPage, type IssuePage, type SiteImage, type SummitPage } from "@/lib/cms/queries";
import type { Media } from "@/payload-types";

/** Linked pages that are not published arrive as a bare ID, with no address to link to. */
const slugOf = (value: unknown) =>
  typeof value === "object" && value !== null && "slug" in value ? String(value.slug) : undefined;

/** `widthOf` can give a picture another width than that of the column. */
export const articleConverters =
  (preview: boolean, { widthOf }: { widthOf?: (image: SiteImage) => string } = {}): JSXConvertersFunction =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    link: (args) => {
      const { fields } = args.node;
      if (fields.linkType === "internal" && !slugOf(fields.doc?.value)) {
        return <>{args.nodesToJSX({ nodes: args.node.children })}</>;
      }
      const link = LinkJSXConverter({
        // The collections are named after their part of the website.
        internalDocToHref: ({ linkNode }) => `/${linkNode.fields.doc?.relationTo}/${slugOf(linkNode.fields.doc?.value)}`,
      }).link;
      return typeof link === "function" ? link(args) : link;
    },
    upload: ({ node }) => {
      const image = toImage(node.value as string | Media, preview);
      if (!image) return null;
      const caption = (node.fields as { caption?: string } | undefined)?.caption;
      return (
        <figure>
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(min-width: 768px) 44rem, 100vw"
            unoptimized={image.unoptimized}
            style={widthOf && { width: widthOf(image) }}
          />
          <ImageCaption caption={caption} credit={image.credit} />
        </figure>
      );
    },
  });

export function ImageCaption({ caption, className = "text-charcoal/65", credit }: { caption?: string; className?: string; credit?: string }) {
  if (!caption && !credit) return null;
  return (
    <figcaption className={`mt-3 text-sm ${className}`}>
      {caption}
      {caption && credit && " · "}
      {credit && <span lang="en">Image: {credit}</span>}
    </figcaption>
  );
}

export function ArticleBody({ body, preview }: { body: AnnouncementPage["body"] | EventPage["body"] | FairworkPage["background"] | IssuePage["body"] | SummitPage["body"]; preview: boolean }) {
  if (!body) return null;
  return <RichText data={body} converters={articleConverters(preview)} className="article-body" />;
}
