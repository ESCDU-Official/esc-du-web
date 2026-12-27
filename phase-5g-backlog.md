# Phase 5G technical backlog

Known issues that are still open. None of them is fixed yet. They were found by testing, and stay in test reports as outstanding until they are.

| Issue | Where | Measured | Possible fix |
|---|---|---|---|
| **Small label contrast.** The label above page titles (“About ESCDU”) is below the 4.5:1 that WCAG 2.2 AA asks for small text. | `Eyebrow` in `src/components/ui/section-heading.tsx`, used on many pages. Other small text in `text-charcoal/60`, such as photograph captions, has the same colour. | About 4.2:1 on the darkest part of the ivory background | `text-charcoal/65`, as on the About page’s captions. Changes approved pages slightly, so it needs approval. |
| **The committee group photograph moves the page when it loads.** No space is reserved for it. | `src/components/committee/directory.tsx` (`w-auto` with `max-h-[80vh]`) | Height 0 to 630 pixels at 1440 wide; layout shift 0.44 on a slow connection | `widthWithin` from `src/components/about/section.tsx`. No visible change once loaded. |
| **The footer moves when its heading font arrives.** | Footer, on every page | Layout shift 0.36 at 1440 wide on a slow connection, when the visitor is already at the footer; none at 390 | A closer fallback font size, or loading that font earlier |
| **Resized copies of withdrawn photographs stay available.** Next.js renews a cached copy each time it is requested, so there is no fixed end. | The server’s image cache | Seen in Phases 4B and 4F | Clear the image cache when a photograph is withdrawn; depends on the hosting |

Layout shifts of 0.1 or less count as good (Core Web Vitals).
