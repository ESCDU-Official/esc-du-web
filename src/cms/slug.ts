import { ValidationError, type CollectionBeforeValidateHook } from "payload";
import type { PageKind } from "./fields";
import { suggestSlug, toSlug } from "./slug-text";

/** Fills in an empty address and refuses to change one that has been public. */
export const manageSlug =
  ({ dateField, noun }: PageKind): CollectionBeforeValidateHook =>
  async ({ collection, data, originalDoc, req }) => {
    if (!data) return data;
    const typed = data.slug === undefined ? originalDoc?.slug : data.slug;
    const slug = toSlug(typed);

    if (originalDoc?.firstPublishedAt) {
      if (slug !== originalDoc.slug) {
        const message = "This address has been public, so it cannot change. Links to it would stop working.";
        throw new ValidationError({ collection: collection.slug, errors: [{ message, path: "slug" }], req }, req.t);
      }
      return data;
    }
    if (slug) return { ...data, slug };

    const base = suggestSlug(data.title ?? originalDoc?.title, data[dateField] ?? originalDoc?.[dateField] ?? data.year, noun);
    for (let n = 1; ; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      const args = { collection: collection.slug as "announcements", depth: 0, limit: 1, req, trash: true } as const;
      const where = { slug: { equals: candidate }, ...(originalDoc?.id && { id: { not_equals: originalDoc.id } }) };
      const taken = (await req.payload.find({ ...args, where })).totalDocs + (await req.payload.find({ ...args, draft: true, where })).totalDocs;
      if (!taken) return { ...data, slug: candidate };
    }
  };
