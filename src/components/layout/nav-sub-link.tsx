import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { NavLink } from "@/content/site";

/**
 * A link inside a menu group (desktop dropdown and mobile accordion). The
 * crimson dash matches the footer's directory links; it stays drawn on the
 * current page. The label slides aside by transform, so the menu never changes
 * size: give it 1.25rem of room on the right. External links open in a new tab
 * and say so.
 */
export function NavSubLink({
  item,
  pathname,
  className = "",
  onClick,
}: {
  item: NavLink;
  pathname: string;
  className?: string;
  onClick?: () => void;
}) {
  const current = pathname === item.href;
  const classes = `group/sub relative block before:absolute before:top-1/2 before:h-px before:bg-crimson before:transition-[width] before:duration-300 focus-visible:-outline-offset-2 ${
    current ? "before:w-3" : "before:w-0 hover:before:w-3 focus-visible:before:w-3"
  } ${className}`;
  const label = `flex items-center transition-transform duration-300 ${
    current ? "translate-x-5" : "group-hover/sub:translate-x-5 group-focus-visible/sub:translate-x-5"
  }`;

  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={classes}>
        <span className={label}>
          {item.label}
          <ArrowUpRight className="ml-1.5 size-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </span>
      </a>
    );
  }
  return (
    <Link href={item.href} aria-current={current ? "page" : undefined} onClick={onClick} className={classes}>
      <span className={label}>{item.label}</span>
    </Link>
  );
}
