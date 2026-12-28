/*
 * The search and filters last used on a page, such as "/blog", kept while the
 * visitor moves around the website, for the links that lead back to it.
 */
const searches = new Map<string, string>();

export const rememberSearch = (page: string) => void searches.set(page, window.location.search);
export const rememberedSearch = (page: string) => searches.get(page) ?? "";
