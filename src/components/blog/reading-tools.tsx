"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Link2 } from "lucide-react";
import { motion, useScroll } from "motion/react";
import { rememberedSearch } from "@/lib/last-search";

const never = () => () => {};

/** Leads to a list as the reader left it, with the same search and filters. */
export function BackToList({ children, className, page }: { children: React.ReactNode; className?: string; page: string }) {
  const search = useSyncExternalStore(never, () => rememberedSearch(page), () => "");
  return (
    <Link href={`${page}${search}`} className={className}>
      <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </Link>
  );
}

/**
 * Its children, and a thin line at the top of the window that shows how much
 * of them has been read. It follows the scrolling and never moves by itself.
 */
export function ReadingProgress({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <div ref={ref} className="relative">
      <motion.div
        aria-hidden="true"
        data-reading-progress
        className="pointer-events-none fixed inset-x-0 top-0 z-[55] h-[3px] origin-left bg-crimson"
        style={{ scaleX: scrollYProgress }}
      />
      {children}
    </div>
  );
}

const item = "inline-flex items-center gap-2 py-1.5 text-sm font-medium text-charcoal/75 transition-colors duration-300 hover:text-forest";

/**
 * Opens the sharing pages of three services. Nothing is loaded from
 * them, and they learn nothing until a reader presses one.
 */
export function ShareArticle({ inRow, noun = "article", title }: { /** Also on wide screens, where they otherwise stand in a side column. */ inRow?: boolean; noun?: string; title: string }) {
  const [copied, setCopied] = useState<"no" | "refused" | "yes">("no");
  const address = () => window.location.origin + window.location.pathname;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address());
      setCopied("yes");
      setTimeout(() => setCopied("no"), 4000);
    } catch {
      setCopied("refused");
    }
  };
  const share = (service: string, parameters: Record<string, string>) =>
    window.open(`${service}?${new URLSearchParams(parameters)}`, "_blank", "noopener,noreferrer");

  return (
    <div role="group" aria-label={`Share this ${noun}`} className={`flex flex-wrap gap-x-5 gap-y-1${inRow ? "" : " lg:flex-col lg:items-start"}`}>
      <button type="button" onClick={copy} className={item}>
        {copied === "yes" ? <Check className="size-4 text-forest" aria-hidden="true" /> : <Link2 className="size-4 text-forest" aria-hidden="true" />}
        {copied === "yes" ? "Link copied" : "Copy link"}
      </button>
      <button type="button" onClick={() => share("https://www.facebook.com/sharer/sharer.php", { u: address() })} className={item}>
        Share on Facebook
      </button>
      <button type="button" onClick={() => share("https://www.linkedin.com/sharing/share-offsite/", { url: address() })} className={item}>
        Share on LinkedIn
      </button>
      <button type="button" onClick={() => share("https://wa.me/", { text: `${title} ${address()}` })} className={item}>
        Share on WhatsApp
      </button>
      <p role="status" className="basis-full text-sm text-charcoal/65">
        {copied === "yes" && <span className="sr-only">Link copied</span>}
        {copied === "refused" && "The browser did not allow copying. Copy the address from the address bar."}
      </p>
    </div>
  );
}
