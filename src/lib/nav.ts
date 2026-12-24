import type { NavLink } from "@/content/site";

/** True on the link's own page and on any page nested beneath its URL. */
export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** True when the link, or any page grouped under it in the menu, is open. */
export function isActiveBranch(pathname: string, item: NavLink): boolean {
  return (
    (!item.external && isActive(pathname, item.href)) ||
    (item.children?.some((child) => isActiveBranch(pathname, child)) ?? false)
  );
}
