import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type Variant = "primary" | "outline" | "light" | "ghost";

/** Base colours + the colour that sweeps in from below on hover. */
const variants: Record<Variant, { base: string; sweep: string }> = {
  primary: {
    base: "bg-forest text-ivory",
    sweep: "before:bg-[linear-gradient(120deg,var(--color-forest-deep),var(--color-leaf))]",
  },
  outline: {
    base: "border border-charcoal/20 text-charcoal hover:text-ivory hover:border-forest",
    sweep: "before:bg-forest",
  },
  light: {
    base: "bg-ivory text-forest-deep",
    sweep: "before:bg-[linear-gradient(120deg,#ffffff,var(--color-mint))]",
  },
  ghost: {
    base: "border border-ivory/30 text-ivory hover:text-forest-deep hover:border-ivory",
    sweep: "before:bg-ivory",
  },
};

/**
 * Link styled as a button: colour sweeps up on hover, arrow swaps out
 * diagonally, and the button compresses slightly when pressed.
 */
export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  icon = true,
}: {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
  icon?: boolean;
}) {
  const v = variants[variant];
  return (
    <Link
      href={href}
      className={`group/btn relative isolate inline-flex items-center gap-3 overflow-hidden rounded-full px-6 py-3.5 text-sm font-medium tracking-wide transition-[color,border-color,transform] duration-500 ease-editorial before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:rounded-[inherit] before:transition-transform before:duration-500 before:ease-editorial hover:before:translate-y-0 focus-visible:before:translate-y-0 active:scale-[0.97] active:duration-150 ${v.base} ${v.sweep} ${className}`}
    >
      {/* a narrow band of light crosses the button once on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-full skew-x-[-20deg] bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.28),transparent)] transition-transform duration-[900ms] ease-editorial group-hover/btn:translate-x-[400%] motion-reduce:hidden"
      />
      <span>{children}</span>
      {icon && (
        <span className="relative inline-flex size-4 overflow-hidden" aria-hidden="true">
          <ArrowUpRight className="absolute size-4 transition-transform duration-500 ease-editorial group-hover/btn:translate-x-4 group-hover/btn:-translate-y-4" />
          <ArrowUpRight className="absolute size-4 -translate-x-4 translate-y-4 transition-transform duration-500 ease-editorial group-hover/btn:translate-x-0 group-hover/btn:translate-y-0" />
        </span>
      )}
    </Link>
  );
}

/** Understated text link with an animated underline. */
export function TextLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`group/link inline-flex items-center gap-2 text-sm font-medium ${className}`}>
      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 ease-editorial group-hover/link:bg-[length:100%_1px]">
        {children}
      </span>
      <ArrowUpRight
        className="size-4 transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
