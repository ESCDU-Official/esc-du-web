"use client";

import { useDocumentInfo, useFormFields } from "@payloadcms/ui";

/** What publishing needs: the field, another that does as well, its name in a sentence, and, if it is only needed sometimes, when. */
export type Need = { path: string; or?: string; name: string; when?: { path: string; equals: string } };

/** A formatted text counts once something is written or inserted in it. */
const written = (value: unknown) => /"text":"[^"]*\S[^"]*"|"type":"(?:upload|table|block|horizontalrule)"/.test(JSON.stringify(value));
const given = (value: unknown, rows?: unknown[]) => (rows ? rows.length > 0 : typeof value === "string" ? Boolean(value.trim()) : value && typeof value === "object" && "root" in value ? written(value) : Boolean(value));

/** At the top of the right column: whether the entry can be published, and what is still missing. */
export function PublishCheck({ needs, section }: { needs: Need[]; section: string }) {
  const { hasPublishedDoc, unpublishedVersionCount } = useDocumentInfo();
  // One text, so typing only draws this again when the answer changes.
  const missing = useFormFields(([fields]) =>
    needs
      .filter(({ or, path, when }) => (!when || fields[when.path]?.value === when.equals) && ![path, or].some((one) => one && given(fields[one]?.value, fields[one]?.rows)))
      .map(({ name }) => name)
      .join(", "),
  );
  const slug = useFormFields(([fields]) => fields.slug?.value as string | undefined);

  return (
    <section className="escdu-uses escdu-check" aria-labelledby="escdu-check" data-ready={missing || (hasPublishedDoc && unpublishedVersionCount > 0) ? undefined : true}>
      <h3 id="escdu-check">On the website</h3>
      {hasPublishedDoc && slug ? (
        <p className="escdu-address">
          <a href={`/${section}/${slug}`} target="_blank" rel="noopener">
            /{section}/{slug}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      ) : (
        <p>Not public yet. Only you can see this.</p>
      )}
      {missing ? (
        <p>
          <strong>Before publishing, add:</strong> {missing}
        </p>
      ) : (
        <p>{!hasPublishedDoc ? "Everything needed is filled in. Look at the preview, then publish." : unpublishedVersionCount > 0 ? "Visitors still see the version from before your changes. Publish them when they are ready." : "Visitors see the latest version."}</p>
      )}
    </section>
  );
}
