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
  content/site.ts       ALL homepage copy, images and data (placeholder)
  components/
    layout/             navbar, footer
    sections/           one file per homepage section
    motion/             Reveal / Stagger / ImageReveal / Parallax primitives
    ui/                 logo, buttons, section headings
```

## Replacing placeholder content

- **Copy, events, publications, committee, gallery:** edit `src/content/site.ts`. The types there are a good starting point for a CMS schema.
- **Photographs:** the images are temporary Unsplash photos, referenced from `src/content/site.ts`. Put official photos in `public/images/` and point `src` at them, e.g. `/images/campus.jpg`. Once no remote images remain, remove `images.remotePatterns` from `next.config.ts`.
- **Logo:** `src/components/ui/logo.tsx` draws a placeholder seal. Swap in the official mark.
- **Colours:** change the hex values in the `@theme` block in `src/app/globals.css`.
