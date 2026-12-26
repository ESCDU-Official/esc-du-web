# ESCDU — Economics Study Center, University of Dhaka

Website for the Economics Study Center (ESCDU), Department of Economics, University of Dhaka.

**Status:** v0.1: homepage only, with placeholder content.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router, Cache Components) + TypeScript
- Tailwind CSS v4: design tokens live in `src/app/globals.css` (`@theme`)
- [Motion](https://motion.dev) for animation (respects `prefers-reduced-motion`)
- [Lucide](https://lucide.dev) icons
- Fonts: Fraunces (serif display) and Inter (sans body), loaded via `next/font`

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint
npm run build && npm start
```

## Project structure

```
src/
  app/                  layout, page, global styles + design tokens
  content/site.ts       fixed texts: navigation, motto, page introductions
  content/sample-homepage.ts  temporary homepage samples, until published in the CMS
  globals/homepage.ts   the editable homepage (Admin > Homepage)
  collections/events.ts  events, shown at /events and /events/[slug]
  lib/event-times.ts    the rules for event status, registration and Dhaka time
  components/
    layout/             navbar, footer
    sections/           one file per homepage section
    motion/             Reveal / Stagger / ImageReveal / Parallax primitives
    ui/                 logo, buttons, section headings
```

## Replacing placeholder content

- **Homepage texts and photographs:** Admin > Homepage. A section shows its sample until it is switched on there and published. Committee members and publication issues are still samples in `src/content/sample-homepage.ts`.
- **Homepage events:** publish at least one event (Admin > Events), then switch on and publish Admin > Homepage Events. It cannot be switched off again.
- **Before launch:** once every section is published, follow the note at the top of `src/content/sample-homepage.ts` to remove the samples and the Unsplash images.
- **Logo:** `src/components/ui/logo.tsx` draws a placeholder seal. Swap in the official mark.
- **Colours:** change the hex values in the `@theme` block in `src/app/globals.css`.
