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
  collections/committees.ts  committees, one per session, shown at /executive-committee and /hall-of-fame
  cms/current-committee.ts   which committee is in office, and how it changes
  collections/publications.ts  volumes of Ceteris Paribus and BSDED, shown at /publications/[series]/[issue]
  content/publications.ts   the names, kinds and colours of the two series
  cms/issue-address.ts  one entry per volume, or per month of the Digest, and what happens to its address when that is corrected
  globals/publication-series.ts  the texts about each series, and the switch for the homepage
  collections/albums.ts  photo albums, shown at /gallery and /gallery/[slug]
  globals/about.ts      the page at /about, separate from the short About section of the homepage
  globals/fairwork-pledge.ts  the page at /fairwork-pledge
  cms/public-text.ts    keeps private contact details and escdu.org out of those two pages
  collections/blog.ts   articles of the ESC Blog, shown at /blog and /blog/[slug]
  content/blog.ts       the Blog's topics, reading time, and what an article needs before it is published
  lib/blog-index.ts     the search on /blog: loads the public list of articles when a visitor first needs it
  collections/monthly-digest.ts  editions of the Monthly Digest, shown at /monthly-digest and /monthly-digest/[slug]
  content/digest.ts     the Digest's edition types, titles and addresses, and what an edition needs before it is published
  content/video.ts      which YouTube addresses are accepted
  components/media/video-player.tsx  a video that contacts YouTube only after a visitor presses Play
  lib/event-times.ts    the rules for event status, registration and Dhaka time
  components/
    layout/             navbar, footer
    sections/           one file per homepage section
    motion/             Reveal / Stagger / ImageReveal / Parallax primitives
    ui/                 logo, buttons, section headings
```

## Replacing placeholder content

- **Homepage texts and photographs:** Admin > Homepage. A section shows its sample until it is switched on there and published.
- **Homepage events:** publish at least one event (Admin > Events), then switch on and publish Admin > Homepage Events. It cannot be switched off again.
- **Committees:** enter one per session (Admin > Committees) and publish it. In the one that is in office, press “Make this the current committee”: it then replaces the sample members on the homepage and appears at /executive-committee. Earlier ones form /hall-of-fame, each at a permanent address. A later committee can be published in advance: it and its photographs stay private until it is made current. For the first import, make the committee in office current before publishing the earlier ones, so that their photographs do not all open in one step. “Preview on homepage” shows any committee in the homepage section to a signed-in administrator only, and each member’s “Portrait framing” chooses which part of the photograph the 4:5 card shows.
- **Publications:** enter one per volume (Admin > Publications). A new volume needs its year, cover, summary, and a PDF or reading link. For a past volume of which some of that is lost, tick “Older issue with incomplete records”: never guess. Correcting a volume number is safe: the address follows, and the old one leads to it. The texts about each series are in Admin > Publication Series. When at least one volume is published, press “Show published volumes on the homepage” there: the sample issues then leave the homepage for good, and no draft is published by it.
- **Photo albums:** enter one per occasion (Admin > Photo Albums). It needs a title, a date or at least a year, and 1 to 40 photographs with alt text. Choose several from the library at once, or drop new files on the page. An album can link to an event, but publishing one never publishes the other. The photographs in the homepage Gallery section are still chosen by hand in Admin > Homepage. Export photographs at about 2,560 pixels on the long side, near 1 MB each: larger files use storage and look no better on the website.
- **About page:** Admin > About ESCDU. Only the opening introduction is required, and a section left empty is not shown. It is independent of the About section in Admin > Homepage. Once published it stays public: edit it and publish again.
- **Fairwork Pledge:** Admin > Fairwork Pledge. It says “A record of the pledge as it was made” until you choose that participation is confirmed and enter the date. If the pledge no longer holds, press Unpublish: the page then says only that it is under development, and the text is kept as a draft.
- **Text of the old website for these two pages:** `npm run content:starting-draft -- about` (or `fairwork-pledge`) shows it with a list of facts to check, without contacting the database. Add the word `save` to store it as a private draft in the database of `.env.local`. It never publishes, and it does nothing if anything was already saved on that page.
- **ESC Blog:** enter one per article (Admin > ESC Blog). It needs a title, a date, a summary, the text and at least one author; photographs, topic, references and PDFs are optional. For an older article, enter the day it first appeared. A date never publishes anything by itself: an article appears when you press Publish, and a day still to come is refused. For a Bangla title, type a short page address in English, because the address cannot change after publishing. If part of an old article is lost, tick “Incomplete article”: it stays a private draft until you remove the mark. Tick “Lead article” to put one at the top; otherwise the latest leads. Topics are listed in `src/content/blog.ts`.
- **Monthly Digest:** enter one edition per month (Admin > Monthly Digest); a month can also have a Bangladesh and a World edition. It needs the month, the year, and at least one thing to watch or read: a YouTube video, a PDF, a reading link, or an article with text. The title is suggested, and can be replaced. For an old edition, choose the month it is about, which may differ from the month in which it was posted, and never guess: without a month it stays a draft. “First published on” is optional and is never filled in for you. If something is lost, tick “Incomplete edition”. Correcting the month is safe: the address follows, and the old one leads to it. Articles can be dragged into another order without breaking shared links. They do not appear in the ESC Blog.
- **Videos and links to other websites:** these stay where they are. This website cannot protect them, change them or take them offline: unpublishing an edition removes only the link. Set a YouTube video to Public or Unlisted with embedding allowed, and a Google Drive file to “Anyone with the link”. For a file that may have to be withdrawn, upload the PDF here instead.
- **PDF links:** a PDF opens through a temporary link: one hour for the PDF of a published volume or Digest edition, so that a long one keeps loading while it is read, and five minutes for everything else. Taking a PDF offline stops new links at once, but a link already given out works until its time is over.
- **Before launch:** once every section is published, follow the note at the top of `src/content/sample-homepage.ts` to remove the samples and the Unsplash images.
- **Logo:** `src/components/ui/logo.tsx` draws a placeholder seal. Swap in the official mark.
- **Colours:** change the hex values in the `@theme` block in `src/app/globals.css`.
