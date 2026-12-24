import Image from "next/image";
import Link from "next/link";
import { brand } from "@/content/site";

/**
 * Official ESCDU logo lockup, linking home.
 *
 * `tone="light"` renders the official reversed variant (ivory lettering) for
 * dark backgrounds; `tone="dark"` renders the original black lettering.
 * Height is fixed by `className`; width follows the file's own proportions.
 */
export function Logo({
  tone = "dark",
  className = "h-10 sm:h-11",
  onClick,
  priority = false,
}: {
  tone?: "dark" | "light";
  className?: string;
  onClick?: () => void;
  priority?: boolean;
}) {
  const asset = tone === "light" ? brand.logoLight : brand.logo;
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="Economics Study Center, University of Dhaka — Home"
      className="group inline-flex shrink-0 items-center"
    >
      {/* Both variants are stacked and cross-faded so tone changes animate. */}
      <span className="relative inline-grid">
        {(["dark", "light"] as const).map((t) => {
          const a = t === "light" ? brand.logoLight : brand.logo;
          return (
            <Image
              key={t}
              src={a.src}
              alt={t === tone ? asset.alt : ""}
              aria-hidden={t !== tone}
              width={a.width}
              height={a.height}
              preload={priority}
              className={`col-start-1 row-start-1 w-auto transition-opacity duration-500 ${className} ${
                t === tone ? "opacity-100" : "opacity-0"
              }`}
            />
          );
        })}
      </span>
    </Link>
  );
}

/** The axis-and-curve mark on its own (no lettering). */
export function LogoMark({ className = "h-10" }: { className?: string }) {
  return (
    <Image
      src={brand.mark.src}
      alt={brand.mark.alt}
      width={brand.mark.width}
      height={brand.mark.height}
      className={`w-auto ${className}`}
    />
  );
}
