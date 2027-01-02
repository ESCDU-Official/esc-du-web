"use client";

import { Link, useConfig, useNav, usePreferences, useWindowInfo } from "@payloadcms/ui";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const KEY = "nav";
/** From here on the menu and an editor fit beside each other. */
const ROOM = "(min-width: 1200px)";

/**
 * Payload opens the menu by itself only on screens wider than 1440 pixels, so on
 * most laptops a new administrator would see a page without any menu. This opens
 * it there as well, unless the administrator has closed it before.
 */
function useOpenOnLaptops() {
  const { navOpen, setNavOpen } = useNav();
  const { getPreference, setPreference } = usePreferences();
  const { breakpoints } = useWindowInfo();
  const laptop = breakpoints.l === true && breakpoints.m === false;
  const known = useRef<boolean | null>(null);

  useEffect(() => {
    if (!laptop || !window.matchMedia(ROOM).matches) return;
    let current = true;
    void getPreference<{ open?: boolean }>(KEY).then((saved) => {
      if (!current) return;
      known.current = saved?.open !== false;
      setNavOpen(known.current);
    });
    return () => {
      current = false;
      known.current = null;
    };
  }, [getPreference, laptop, setNavOpen]);

  useEffect(() => {
    if (known.current === null || known.current === navOpen) return;
    known.current = navOpen;
    void setPreference(KEY, { open: navOpen }, true);
  }, [navOpen, setPreference]);
}

/** The way back to the start, above the groups. */
export function NavDashboard() {
  const { config } = useConfig();
  const pathname = usePathname();
  useOpenOnLaptops();
  const { admin } = config.routes;
  return (
    <Link href={admin} prefetch={false} className="escdu-nav-link" data-icon="dashboard" aria-current={pathname === admin ? "page" : undefined}>
      Dashboard
    </Link>
  );
}

/** Below the groups: what belongs to the administrator and not to the website. */
export function NavAccount() {
  const { config } = useConfig();
  const pathname = usePathname();
  const href = `${config.routes.admin}/account`;
  return (
    <div className="escdu-nav-end">
      <Link href={href} prefetch={false} className="escdu-nav-link" data-icon="user" aria-current={pathname === href ? "page" : undefined}>
        Your account
      </Link>
      <a href="/" target="_blank" rel="noopener" className="escdu-nav-link" data-icon="website">
        View website<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

/** Payload's own one is a symbol without words. */
export function SignOut() {
  const { config } = useConfig();
  return (
    <Link href={`${config.routes.admin}${config.admin.routes.logout}`} prefetch={false} className="escdu-nav-link nav__log-out" data-icon="signout">
      Sign out
    </Link>
  );
}
