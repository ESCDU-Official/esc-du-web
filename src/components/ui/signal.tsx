/**
 * The site's shared hover motif: a small line graph that draws itself and
 * ends in a crimson data point when its `.signal-host` ancestor is hovered
 * (pointer devices) or holds keyboard focus. Pure CSS (see globals.css).
 */
export function Signal({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 32" fill="none" className={`signal pointer-events-none overflow-visible ${className}`}>
      <path
        d="M2 27 C 16 26, 24 15, 38 18 S 60 29, 74 20 S 98 9, 114 6"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="114" cy="6" r="3.5" fill="#d94b50" />
    </svg>
  );
}
