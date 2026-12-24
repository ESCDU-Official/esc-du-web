/**
 * Tiny axis-and-curve glyph echoing the ESCDU logo mark — used as a bullet,
 * divider and motif. Decorative.
 */
export function CurveGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <path d="M4 2.5H6.5M4 2.5V17H17.5V14.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.5 18.5C8 15.5 13 11 15.5 4" stroke="#d94b50" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
