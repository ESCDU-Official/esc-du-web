"use client";

import { Link, useAuth, useConfig, useTheme } from "@payloadcms/ui";
import { useRef, type ToggleEvent } from "react";

const MENU = "escdu-account-menu";
const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "auto", label: "Automatic" },
] as const;

/** "tanvir.hasan@…" gives TH, "office@…" gives O. */
const initialsOf = (email: string) =>
  email
    .split("@")[0]
    .split(/[^\p{L}]+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "A";

/**
 * The account button at the top right, in the place of Payload's plain link.
 * It is a native popover: the browser itself closes it with Escape or a click
 * elsewhere, returns the focus, and tells screen readers whether it is open.
 */
export function AccountMenu() {
  const { user } = useAuth();
  const { config } = useConfig();
  // "auto" is missing in the type of setTheme; Payload's own account page passes it all the same.
  const { autoMode, setTheme, theme } = useTheme();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  if (!user?.email) return null;

  const { admin } = config.routes;
  const close = () => menu.current?.hidePopover();
  /** Under the button. The page can have been scrolled, and the window can have any width. */
  const place = ({ newState }: ToggleEvent<HTMLDivElement>) => {
    if (newState !== "open" || !button.current || !menu.current) return;
    const { bottom, right } = button.current.getBoundingClientRect();
    menu.current.style.top = `${bottom + 8}px`;
    menu.current.style.right = `${Math.max(12, document.documentElement.clientWidth - right)}px`;
  };
  const initials = initialsOf(user.email);
  const chosen = autoMode ? "auto" : theme;

  return (
    <div className="escdu-account">
      <button ref={button} type="button" popoverTarget={MENU} className="escdu-account__button">
        <span className="escdu-avatar" aria-hidden="true">
          {initials}
        </span>
        <span className="escdu-account__name">Account</span>
      </button>
      <div ref={menu} id={MENU} popover="auto" role="group" aria-label="Account" className="escdu-account__menu" onBeforeToggle={place}>
        <div className="escdu-account__who">
          <span className="escdu-avatar" aria-hidden="true">
            {initials}
          </span>
          <p>
            <strong>Administrator</strong>
            <span>{user.email}</span>
          </p>
        </div>
        <ul>
          <li>
            <Link href={`${admin}/account`} prefetch={false} onClick={close} data-icon="user">
              Account settings
            </Link>
          </li>
          <li>
            <Link href={`${admin}/account#change-password`} prefetch={false} onClick={close} data-icon="key">
              Change password
            </Link>
          </li>
          <li>
            <a href="/" target="_blank" rel="noopener" onClick={close} data-icon="website">
              View website<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
        <div className="escdu-account__theme" role="group" aria-label="Appearance">
          <span>Appearance</span>
          <div>
            {themes.map(({ label, value }) => (
              <button key={value} type="button" aria-pressed={chosen === value} onClick={() => setTheme(value as typeof theme)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <Link href={`${admin}${config.admin.routes.logout}`} prefetch={false} onClick={close} className="escdu-account__out" data-icon="signout">
          Sign out
        </Link>
      </div>
    </div>
  );
}
