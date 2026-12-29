"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { revealTarget } from "@/lib/reveal-target";
import { announceJump, setLenis } from "@/lib/smooth-scroll";

/**
 * Smooth wheel scrolling (Lenis). The wheel eases into place with a short,
 * gentle glide instead of stopping dead; everything else stays native:
 *
 * - Touch keeps the device's own momentum (`syncTouch: false`), and keyboard,
 *   scrollbar and find-in-page still scroll the window natively (Lenis follows).
 * - One loop: Lenis is advanced by GSAP's ticker, and every Lenis scroll
 *   updates ScrollTrigger in the same frame (pins and scrubs stay in sync).
 *   Motion reads the real window scroll, so it needs no adapter.
 * - Same-page anchor links glide to their target, update the URL and move
 *   focus there (keyboard users land where they expect).
 * - Visitors who prefer reduced motion get plain native scrolling.
 */
export function SmoothScroll() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;
    const follow = (lenis: Lenis) => {
      const y = window.scrollY;
      if (Math.abs(lenis.animatedScroll - y) > 1) lenis.animatedScroll = lenis.targetScroll = y;
    };
    const tick = (time: number) => {
      if (!lenis) return;
      // Keep Lenis's idea of the position honest. After a glide, a native
      // scroll it didn't make (router scroll-to-top, ScrollTrigger refresh,
      // scrollTo from code) can be swallowed, leaving Lenis on a stale value
      // so the next wheel or anchor jump would start from the wrong place.
      if (!lenis.isScrolling) follow(lenis);
      lenis.raf(time * 1000);
    };

    const onAnchorClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank") return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      announceJump();
      // Without gliding, the jump itself is the router's or the browser's.
      // The router stays where it is if the address already names the target.
      if (!lenis) {
        if (location.href === url.href) target.scrollIntoView();
        return;
      }
      // Ours alone: stop the browser's jump and the router's own hash scroll.
      e.preventDefault();
      e.stopPropagation();
      // A page may keep the target closed until now, or show it in place.
      if (!revealTarget(target)) return;
      // What opened may have made the browser move the page to keep its place.
      target.getBoundingClientRect();
      follow(lenis);
      // Lenis already honours the page's scroll-padding-top (fixed navbar).
      lenis.scrollTo(target, {
        duration: 1.1,
        onComplete: () => {
          if (!target.hasAttribute("tabindex") && !target.matches("a,button,input,select,textarea")) {
            target.setAttribute("tabindex", "-1");
          }
          target.focus({ preventScroll: true });
        },
      });
      if (location.hash !== url.hash) history.pushState(null, "", url.hash);
    };

    const enable = () => {
      if (lenis) return;
      lenis = new Lenis({
        lerp: 0.1, // a short, gentle glide; higher = snappier, lower = floatier
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false, // touch scrolling stays fully native
        stopInertiaOnNavigate: true, // no glide carried into a route change
        autoRaf: false, // driven by GSAP's ticker below
      });
      lenis.on("scroll", ScrollTrigger.update);
      if (process.env.NODE_ENV !== "production") (window as unknown as { __lenis: Lenis }).__lenis = lenis;
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);
    };
    const disable = () => {
      if (!lenis) return;
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenis = null;
      setLenis(null);
    };
    const sync = () => (media.matches ? disable() : enable());

    sync();
    media.addEventListener("change", sync);
    window.addEventListener("click", onAnchorClick, { capture: true });
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("click", onAnchorClick, { capture: true });
      disable();
    };
  }, []);

  return null;
}
