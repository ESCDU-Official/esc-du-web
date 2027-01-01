import type { ResourceSection } from "@/content/resources";
import type { SiteResource } from "@/lib/cms/queries";

/*
 * The whole list of a section, in the browser. It is read once, when a visitor
 * first needs more than the page holds, and then kept while they move around
 * the website, so that Back finds the same list at once.
 */

const FRESH_MS = 5 * 60_000;
const stored = new Map<ResourceSection, { at: number; list: SiteResource[] }>();
const pending = new Map<ResourceSection, Promise<SiteResource[]>>();

export const knownResources = (section: ResourceSection) => stored.get(section)?.list;

export function loadResources(section: ResourceSection): Promise<SiteResource[]> {
  const known = stored.get(section);
  if (known && Date.now() - known.at < FRESH_MS) return Promise.resolve(known.list);
  let request = pending.get(section);
  if (!request) {
    request = fetch(`/resources/list/${section}`, { cache: "no-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`The list of resources answered ${response.status}`);
        const list = (await response.json()) as SiteResource[];
        stored.set(section, { at: Date.now(), list });
        return list;
      })
      .finally(() => pending.delete(section));
    pending.set(section, request);
  }
  return request;
}
