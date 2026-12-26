import { Link } from "@payloadcms/ui";
import type { UIFieldServerProps } from "payload";
import { assetKey, findAssetUses } from "../../cms/assets";
import { isUploadSlug, uploadRules } from "../../cms/uploads";

/** Lists the content that uses this image or PDF, so the effect of a change is clear. */
export async function ImageUses({ collectionSlug, id, req }: UIFieldServerProps) {
  if (!id || !req.user || !isUploadSlug(collectionSlug)) return null;
  const asset = { collection: collectionSlug, id };
  const uses = (await findAssetUses(req, [asset])).get(assetKey(asset)) ?? [];
  const { totalDocs: isPublic } = await req.payload.count({
    collection: collectionSlug,
    where: { and: [{ id: { equals: id } }, { _status: { equals: "published" } }] },
  });
  const onWebsite = uses.some((use) => use.live);
  const { noun } = uploadRules[collectionSlug];
  return (
    <section className="escdu-uses" aria-labelledby="escdu-uses">
      <h3 id="escdu-uses">Where this {noun} is used</h3>
      {uses.length ? (
        <>
          <p>
            {onWebsite
              ? `Publishing a change here updates every page below. When none of them is on the website any more, this ${noun} is taken off it too.`
              : isPublic
                ? `This ${noun} is public, although no published page uses it. It stays public until you unpublish it.`
                : `This ${noun} is not public. It goes public when a page below appears on the website.`}{" "}
            It cannot be deleted while it is in use.
          </p>
          <ul>
            {uses.map((use) => (
              <li key={use.href}>
                <Link href={use.href} prefetch={false}>
                  {use.title}
                </Link>
                <span>
                  {use.label} · {use.live ? "on the website" : use.waiting ? "published, not shown yet" : "draft"}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          {isPublic
            ? `No page uses this ${noun}, but it is public because it was published here. It stays public until you unpublish it.`
            : "Not used yet."}
        </p>
      )}
    </section>
  );
}
