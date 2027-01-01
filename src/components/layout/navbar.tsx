"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { DesktopNav } from "@/components/layout/desktop-nav";
import { MobileNavItem } from "@/components/layout/mobile-nav-item";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { EASE } from "@/components/motion/reveal";
import { ScrollTrigger } from "@/lib/gsap";
import { useHeroBehindNav } from "@/lib/hero-state";
import { isActiveBranch } from "@/lib/nav";
import { getLenis, onJump } from "@/lib/smooth-scroll";
import { menuWith, site, type NavLink } from "@/content/site";

/** `summits`: the editions listed under the Bangladesh Economics Summit. */
export function Navbar({ summits }: { summits: NavLink[] }) {
  const pathname = usePathname();
  const navItems = useMemo(() => menuWith(summits), [summits]);
  const [scrolled, setScrolled] = useState(false);
  // True while the homepage hero (including its pinned scroll sequence) is
  // still behind the bar — the bar stays transparent with the light logo.
  // Reported by the Hero itself (see lib/hero-state).
  const inHero = useHeroBehindNav();
  const [open, setOpen] = useState(false);
  // The unfolded group in the mobile menu.
  const [expanded, setExpanded] = useState<string | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  // A ScrollTrigger instead of a scroll listener: state changes only when the
  // 24px threshold is actually crossed.
  useEffect(() => {
    // "Scrolled" means past 24px — including the very bottom of the page,
    // where a trigger's end would otherwise count as having been left.
    const past = ScrollTrigger.create({
      start: 24,
      end: "max",
      onEnter: () => setScrolled(true),
      onEnterBack: () => setScrolled(true),
      onLeave: () => setScrolled(true),
      onLeaveBack: () => setScrolled(false),
      onRefresh: (self) => setScrolled(self.scroll() > 24),
    });
    return () => past.kill();
  }, [pathname]);

  // Close the mobile menu whenever the route changes (state adjusted during
  // render rather than in an effect, as React recommends).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // The same when a link in it leads to a part of this page, before the page moves there.
  useEffect(() => onJump(() => flushSync(() => setOpen(false))), []);

  // While the mobile menu is open: lock page scroll, keep keyboard focus out of
  // the covered page, and close on Escape or when the desktop bar takes over
  // (a tablet turned to landscape).
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    getLenis()?.stop();
    const covered = document.querySelectorAll<HTMLElement>("#main, footer");
    covered.forEach((el) => (el.inert = true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onDesktop = () => setOpen(false);
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.body.style.overflow = prev;
      getLenis()?.start();
      covered.forEach((el) => (el.inert = false));
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open]);

  // On the homepage the bar stays transparent over the dark hero.
  const overHero = pathname === "/" && (!scrolled || inHero);
  const light = overHero || open;

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <motion.div
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
        className={`border-b transition-[background-color,border-color] duration-500 ${
          light
            ? "border-transparent bg-transparent"
            : scrolled
              ? "border-charcoal/10 bg-ivory/85 backdrop-blur-md"
              : "border-transparent bg-ivory"
        }`}
      >
        <nav
          aria-label="Primary"
          className={`container-x flex items-center justify-between transition-[height] duration-500 ${scrolled ? "h-16" : "h-20 lg:h-24"}`}
        >
          <div className="relative z-10">
            <Logo
              tone={light ? "light" : "dark"}
              priority
              className={`transition-[height] duration-500 ${scrolled ? "h-9 sm:h-10" : "h-10 sm:h-12"}`}
              onClick={() => setOpen(false)}
            />
          </div>

          <DesktopNav items={navItems} pathname={pathname} light={light} />

          <div className="flex items-center gap-3">
            <div className="hidden lg:block">
              {/* The row is a few pixels short just above 1024px: trim the padding there, never the label. */}
              <ButtonLink
                href="/about"
                variant={light ? "light" : "primary"}
                className="whitespace-nowrap max-[65rem]:px-5"
              >
                Explore ESCDU
              </ButtonLink>
            </div>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => {
                // Opens with the current section unfolded.
                setExpanded(navItems.find((i) => i.children && isActiveBranch(pathname, i))?.href ?? null);
                setOpen((v) => !v);
              }}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className={`relative z-10 inline-flex size-11 items-center justify-center rounded-full border transition-colors duration-500 lg:hidden ${
                light ? "border-ivory/30 text-ivory" : "border-charcoal/15 text-charcoal"
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={open ? "x" : "menu"}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {open ? <X className="size-5" /> : <Menu className="size-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </nav>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 -z-10 flex flex-col bg-forest-deep text-ivory lg:hidden"
            initial={{ clipPath: "circle(0% at calc(100% - 3rem) 2.5rem)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 3rem) 2.5rem)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 3rem) 2.5rem)" }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            {/* Starts below the bar, so unfolded lists scroll beneath the logo, not behind it. */}
            <nav aria-label="Mobile" data-lenis-prevent className="mt-20 flex flex-1 flex-col overflow-y-auto overscroll-contain">
              <motion.ul
                className="container-x mt-8 flex flex-1 flex-col gap-1"
                initial="hidden"
                animate="show"
                exit="hidden"
                variants={{
                  hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
                  show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } },
                }}
              >
                {navItems.map((item, i) => (
                  <motion.li
                    key={item.href}
                    className="shrink-0 overflow-hidden border-b border-ivory/10"
                    variants={{
                      hidden: { y: "100%", opacity: 0 },
                      show: { y: 0, opacity: 1, transition: { duration: 0.6, ease: EASE } },
                    }}
                  >
                    <MobileNavItem
                      item={item}
                      index={i}
                      pathname={pathname}
                      expanded={expanded === item.href}
                      onToggle={() => setExpanded((v) => (v === item.href ? null : item.href))}
                      onNavigate={() => setOpen(false)}
                    />
                  </motion.li>
                ))}
              </motion.ul>
            </nav>
            <motion.div
              className="container-x flex flex-col gap-4 pb-10 pt-6 text-sm text-ivory/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.5 } }}
              exit={{ opacity: 0 }}
            >
              <div className="self-start" onClick={() => setOpen(false)}>
                <ButtonLink href="/about" variant="light">
                  Explore ESCDU
                </ButtonLink>
              </div>
              <p>
                {site.department}, {site.university}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
