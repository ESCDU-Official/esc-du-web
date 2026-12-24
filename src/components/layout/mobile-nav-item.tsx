"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { NavSubLink } from "@/components/layout/nav-sub-link";
import { EASE } from "@/components/motion/reveal";
import type { NavItem } from "@/content/site";
import { isActiveBranch } from "@/lib/nav";

/**
 * One row of the full-screen menu. Plain items are links; items with pages
 * beneath them are buttons that unfold their list (whose first entry is the
 * item's own page).
 */
export function MobileNavItem({
  item,
  index,
  pathname,
  expanded,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  index: number;
  pathname: string;
  expanded: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const active = isActiveBranch(pathname, item);
  const row = `flex w-full items-baseline gap-4 py-4 text-left font-serif text-4xl tracking-tight transition-colors sm:text-5xl ${
    active ? "italic text-ivory" : "text-ivory/70 hover:text-ivory"
  }`;
  const label = (
    <>
      <span className={`font-sans text-xs not-italic ${active ? "text-crimson" : "text-ivory/40"}`}>
        {String(index + 1).padStart(2, "0")}
      </span>
      {item.label}
    </>
  );
  const sub = "py-2.5 text-base text-ivory/70 transition-colors hover:text-ivory focus-visible:outline-mint aria-[current]:text-ivory";

  if (!item.children) {
    return (
      <Link href={item.href} aria-current={active ? "page" : undefined} onClick={onNavigate} className={row}>
        {label}
        {active && (
          <span className="ml-auto self-center font-sans text-[0.65rem] not-italic uppercase tracking-[0.2em] text-crimson">
            Current page
          </span>
        )}
      </Link>
    );
  }

  const panelId = `mobile-panel-${item.label.toLowerCase()}`;
  return (
    <>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        onClick={onToggle}
        className={`${row} focus-visible:-outline-offset-2`}
      >
        {label}
        <ChevronDown
          className={`ml-auto size-5 shrink-0 self-center text-ivory/60 transition-transform duration-500 ease-editorial ${expanded ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={panelId}
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            {/* Indented to line up with the label, past the index number. */}
            <ul className="pb-5 pl-8">
              {item.children.map((l) => (
                <li key={l.href}>
                  <NavSubLink item={l} pathname={pathname} className={sub} onClick={onNavigate} />
                  {l.children && (
                    <ul aria-label={l.label} className="mb-2 border-l border-ivory/15 pl-5">
                      {l.children.map((c) => (
                        <li key={c.href}>
                          <NavSubLink item={c} pathname={pathname} className={sub} onClick={onNavigate} />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
