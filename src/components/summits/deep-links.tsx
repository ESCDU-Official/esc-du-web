"use client";

import { useEffect } from "react";
import { onReveal, revealTarget } from "@/lib/reveal-target";
import { getLenis } from "@/lib/smooth-scroll";
import { layOutWhenIdle } from "./lay-out";

const MARK = "escduProfile";
const isMarked = () => Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);
const isProfile = (element: Element | null): element is HTMLDialogElement => element instanceof HTMLDialogElement && element.hasAttribute("data-profile");

/** The part of a Summit's page that an address names, if there is one. */
function named(hash: string) {
  try {
    const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    return target?.closest("[data-summit]") ? target : null;
  } catch {
    return null;
  }
}

/**
 * Makes every address of a Summit's page work: #session-… opens the session,
 * on whichever day it is, and #person-… shows the profile over the page, so
 * that a visitor keeps their place. Back closes a profile again.
 *
 * Everything it opens is in the page already. It only decides what is open.
 */
export function DeepLinks() {
  useEffect(() => {
    const page = document.querySelector("[data-summit]");
    return page ? layOutWhenIdle(page) : undefined;
  }, []);
  useEffect(() => {
    let profile: HTMLDialogElement | null = null;
    let opener: HTMLElement | null = null;
    let undo = () => {};

    const close = () => {
      if (!profile) return;
      const was = profile;
      profile = null;
      was.close();
      undo();
      opener?.focus({ preventScroll: true });
    };
    const open = (dialog: HTMLDialogElement) => {
      if (profile === dialog) return;
      close();
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // The page keeps its width without the scrollbar, so nothing behind moves.
      const { overflow, paddingRight } = document.body.style;
      const bar = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (bar > 0) document.body.style.paddingRight = `${bar}px`;
      getLenis()?.stop();
      undo = () => {
        document.body.style.overflow = overflow;
        document.body.style.paddingRight = paddingRight;
        getLenis()?.start();
      };
      profile = dialog;
      dialog.showModal();
      dialog.scrollTop = 0;
      const hash = `#${dialog.id}`;
      if (window.location.hash !== hash) window.history.pushState({ [MARK]: true }, "", hash);
    };
    /** The visitor is done with the profile. */
    const leave = () => {
      if (!profile) return;
      if (isMarked()) return window.history.back();
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      close();
    };

    const stop = onReveal(document, (target, event) => {
      if (isProfile(target)) {
        event.preventDefault();
        return open(target);
      }
      close();
      for (let part = target.closest("details"); part; part = part.parentElement?.closest("details") ?? null) part.open = true;
      target.querySelector<HTMLDetailsElement>(":scope > details[data-opens]")?.setAttribute("open", "");
    });

    const arrive = () => {
      const target = named(window.location.hash);
      if (target && revealTarget(target)) target.scrollIntoView({ behavior: "instant" });
    };
    const onPopState = () => {
      const target = named(window.location.hash);
      if (isProfile(target)) return void revealTarget(target);
      // After a profile the page is still where it was.
      if (profile) return close();
      arrive();
    };
    const onClick = (event: MouseEvent) => {
      const at = event.target as Element;
      if (profile && (at === profile || at.closest("[data-close]"))) return leave();
      // With smooth scrolling, components/layout/smooth-scroll.tsx asks for the same.
      if (getLenis() || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = at.closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link && named(link.hash);
      if (target && !revealTarget(target)) event.preventDefault();
    };
    const onCancel = (event: Event) => {
      if (!isProfile(event.target as Element)) return;
      event.preventDefault();
      leave();
    };
    /** Browsers close a dialog by themselves when Escape is pressed twice. */
    const onClose = (event: Event) => {
      if (event.target === profile) leave();
    };

    // Once the rest of the page is ready to open what the address names.
    const first = window.setTimeout(arrive);
    window.addEventListener("popstate", onPopState);
    document.addEventListener("click", onClick);
    document.addEventListener("cancel", onCancel, true);
    document.addEventListener("close", onClose, true);
    return () => {
      window.clearTimeout(first);
      stop();
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("click", onClick);
      document.removeEventListener("cancel", onCancel, true);
      document.removeEventListener("close", onClose, true);
      if (profile) undo();
    };
  }, []);
  return null;
}
