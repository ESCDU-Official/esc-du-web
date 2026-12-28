import { ValidationError, type CollectionBeforeValidateHook } from "payload";
import type { PageKind } from "./fields";
import { suggestSlug, toSlug } from "./slug-text";

/**
 * Fills in an empty address and refuses to change one that has been public.
 * The database itself refuses to publish the same address twice. `refuseTaken`
 * says so earlier, already when a draft is saved.
 */
export const manageSlug =
  ({ dateField, noun }: PageKind, { refuseTaken = false } = {}): CollectionBeforeValidateHook =>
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
    /** By another item, in the trash too, on the website or in a draft. */
    const isTaken = async (address: string) => {
      const args = { collection: collection.slug as "announcements", depth: 0, limit: 1, req, trash: true } as const;
      const where = { slug: { equals: address }, ...(originalDoc?.id && { id: { not_equals: originalDoc.id } }) };
      return (await req.payload.find({ ...args, where })).totalDocs + (await req.payload.find({ ...args, draft: true, where })).totalDocs > 0;
    };
    if (slug) {
      if (refuseTaken && slug !== originalDoc?.slug && (await isTaken(slug))) {
        const message = `Another ${noun} already has this address, perhaps one in the trash. Choose a different one.`;
        throw new ValidationError({ collection: collection.slug, errors: [{ message, path: "slug" }], req }, req.t);
      }
      return { ...data, slug };
    }

    const base = suggestSlug(data.title ?? originalDoc?.title, data[dateField] ?? originalDoc?.[dateField] ?? data.year, noun);
    for (let n = 1; ; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      if (!(await isTaken(candidate))) return { ...data, slug: candidate };
    }
  };
