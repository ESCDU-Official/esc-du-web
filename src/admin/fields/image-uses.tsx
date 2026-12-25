import { Link } from "@payloadcms/ui";
import type { UIFieldServerProps } from "payload";
import { findAssetUses } from "../../cms/assets";

/** Lists the content that uses this image, so the effect of a change is clear. */
export async function ImageUses({ id, req }: UIFieldServerProps) {
  if (!id || !req.user) return null;
  const uses = await findAssetUses(req, "media", id);
  return (
    <section className="escdu-uses" aria-labelledby="escdu-uses">
      <h3 id="escdu-uses">Where this image is used</h3>
      {uses.length ? (
        <>
          <p>Publishing a change here updates every page below. The image cannot be deleted while it is in use.</p>
          <ul>
            {uses.map((use) => (
              <li key={use.href}>
                <Link href={use.href} prefetch={false}>
                  {use.title}
                </Link>
                <span>
                  {use.label} · {use.live ? "on the website" : "draft"}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Not used yet.</p>
      )}
    </section>
  );
}
