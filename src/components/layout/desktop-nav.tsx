"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { NavSubLink } from "@/components/layout/nav-sub-link";
import { EASE } from "@/components/motion/reveal";
import type { NavItem, NavLink } from "@/content/site";
import { isActiveBranch } from "@/lib/nav";
import { onJump } from "@/lib/smooth-scroll";

/** Grace period for the pointer to travel from the bar into the panel. */
const CLOSE_DELAY = 160;

const panelId = (item: NavLink) => `nav-panel-${item.label.toLowerCase()}`;

/** The dropdown: the group's pages, with any nested set in a second column. */
function Panel({
  item,
  light,
  pathname,
  onNavigate,
}: {
  item: NavLink;
  light: boolean;
  pathname: string;
  onNavigate: () => void;
}) {
  const links = item.children ?? [];
  const nested = links.filter((l) => l.children);
  const row = `rounded-md py-2 pr-8 pl-3 text-sm whitespace-nowrap transition-colors duration-300 ${
    light ? "text-ivory/75 hover:text-ivory focus-visible:outline-mint aria-[current]:text-ivory" : "text-charcoal/75 hover:text-forest aria-[current]:text-forest"
  }`;
  const heading = `rounded-md py-2 pr-8 pl-3 font-serif text-lg leading-tight tracking-tight whitespace-nowrap transition-colors duration-300 ${
    light ? "text-ivory focus-visible:outline-mint" : "text-forest-deep hover:text-forest"
  }`;

  return (
    // The padding bridges the gap to the bar, so the pointer never leaves the group.
    <div id={panelId(item)} className="absolute top-full left-1/2 -translate-x-1/2 pt-3">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
        transition={{ duration: 0.35, ease: EASE }}
        data-lenis-prevent
        className={`flex max-h-[calc(100svh-7rem)] overflow-y-auto rounded-[1.25rem] p-3 shadow-[0_40px_60px_-35px_rgb(10_31_21/0.7)] ring-1 ${
          light ? "bg-forest-deep ring-ivory/10" : "bg-ivory ring-charcoal/10"
        }`}
      >
        <ul className="min-w-44">
          {links
            .filter((l) => !l.children)
            .map((l) => (
              <li key={l.href}>
                <NavSubLink item={l} pathname={pathname} className={row} onClick={onNavigate} />
              </li>
            ))}
        </ul>
        {nested.map((group) => (
          <div key={group.href} className={`ml-3 border-l pl-3 ${light ? "border-ivory/10" : "border-charcoal/10"}`}>
            <NavSubLink item={group} pathname={pathname} className={heading} onClick={onNavigate} />
            <ul aria-label={group.label}>
              {group.children?.map((l) => (
                <li key={l.href}>
                  <NavSubLink item={l} pathname={pathname} className={row} onClick={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/**
 * The bar's links. A hover pill follows the pointer and a crimson line marks
 * the current section. Items with pages beneath them also open a dropdown:
 *  - mouse: on hover (clicking the label still goes to its page)
 *  - keyboard: the arrow button after the label, or ↓; Escape closes
 *  - touch: the first tap opens, a second tap on the label follows it
 */
export function DesktopNav({ items, pathname, light }: { items: NavItem[]; pathname: string; light: boolean }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const timer = useRef(0);

  const show = (href: string | null) => {
    clearTimeout(timer.current);
    setOpen(href);
  };
  const close = () => show(null);

  // Close on navigation (state adjusted during render, as in Navbar).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
  }

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => onJump(() => setOpen(null)), []);

  // Escape closes and returns focus to the arrow; so does pressing elsewhere.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const group = list.current?.querySelector(`[data-group="${open}"]`);
      if (group?.contains(document.activeElement)) group.querySelector("button")?.focus();
      setOpen(null);
    };
    const onPress = (e: PointerEvent) => {
      if (!list.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  const pill = hovered ?? open;

  return (
    <ul
      ref={list}
      className="hidden items-center lg:flex"
      onMouseLeave={() => setHovered(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHovered(null);
      }}
    >
      {items.map((item) => {
        const group = !!item.children;
        const active = isActiveBranch(pathname, item);
        const isOpen = open === item.href;
        const isHovered = pill === item.href;
        const color = isHovered
          ? light
            ? "text-forest"
            : "text-charcoal"
          : light
            ? active
              ? "text-ivory"
              : "text-ivory/75"
            : active
              ? "text-forest"
              : "text-charcoal/75";
        return (
          <li
            key={item.href}
            className="relative"
            data-group={group ? item.href : undefined}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") show(group ? item.href : null);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== "mouse") return;
              clearTimeout(timer.current);
              timer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY);
            }}
            onBlur={(e) => {
              if (isOpen && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
            }}
            onKeyDown={(e) => {
              if (!group || isOpen || e.key !== "ArrowDown") return;
              e.preventDefault();
              show(item.href);
            }}
          >
            <Link
              href={item.href}
              aria-current={pathname === item.href ? "page" : active ? "true" : undefined}
              onMouseEnter={() => setHovered(item.href)}
              onFocus={() => setHovered(item.href)}
              onClick={(e) => {
                const { pointerType } = e.nativeEvent as PointerEvent;
                if (group && !isOpen && (pointerType === "touch" || pointerType === "pen")) {
                  e.preventDefault();
                  show(item.href);
                } else close();
              }}
              className={`relative z-10 block px-3.5 py-2 text-sm transition-colors duration-300 xl:px-4 ${color}`}
            >
              {item.label}
              {active && (
                // Glides to the new item on navigation, ending in a data point.
                <motion.span
                  layoutId="nav-active"
                  aria-hidden="true"
                  className="absolute inset-x-3.5 bottom-0.5 h-px bg-crimson after:absolute after:-top-[2px] after:-right-[2px] after:size-[5px] after:rounded-full after:bg-crimson xl:inset-x-4"
                  transition={{ type: "spring", stiffness: 320, damping: 32 }}
                />
              )}
            </Link>
            {group && (
              // Drawn in the label's own right padding, so the bar's spacing is unchanged. The part that can
              // be pressed reaches 8 pixels into the next label's empty padding, to be 24 pixels wide.
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId(item) : undefined}
                aria-label={`${item.label} menu`}
                onFocus={() => setHovered(item.href)}
                onClick={(e) => {
                  // A mouse has already opened it by hovering, so a click keeps it open.
                  const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
                  show(isOpen && !mouse ? null : item.href);
                }}
                className={`absolute inset-y-0 -right-2 z-20 flex w-6 items-center pr-2 justify-center rounded-full transition-colors duration-300 focus-visible:outline-offset-0 ${color}`}
              >
                <ChevronDown
                  className={`size-2.5 transition-transform duration-300 ease-editorial ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            )}
            {isHovered && (
              <motion.span
                layoutId="nav-hover"
                className={`absolute inset-0 rounded-full ${light ? "bg-ivory" : "bg-sage"}`}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                aria-hidden="true"
              />
            )}
            <AnimatePresence>
              {group && isOpen && <Panel item={item} light={light} pathname={pathname} onNavigate={close} />}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
