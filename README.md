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
  cms/grouped-files.ts  publishes or withdraws all files of a page together (see “Before updating Payload”)
  cms/form-limits.ts    how large a form in the admin can be
  admin/open-form.tsx   keeps rows right in every editor when the server answers late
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
  collections/summits.ts  editions of the Economics Summit, one entry each
  components/summits/   the public page of an edition: edition.tsx puts it together, summit.css has its styles. The files named overview… are /summits, and curve.ts places the editions on its graph
  lib/reveal-target.ts  lets a page open what a link inside it leads to, such as a session on another day
  content/summits.ts    a Summit's lists of choices, status, dates, and what it needs before it is published
  cms/summit-rules.ts   checks a Summit as a whole: people in sessions, files, linked event, registration
  globals/summit-overview.ts  the texts about the Summit in general, for /summits
  collections/resources.ts  entries of Study Resources, Research and the Digital Library. So far only in the admin: the public pages do not show them yet
  content/resources.ts  the three sections with their types and fields, and what an entry needs before it is published
  cms/link-key.ts       decides when two links are the same address
  cms/exact-restore.ts  restores an old version without what was filled in after it. So far for Resources and Resource Pages
  globals/resource-pages.ts  the introductions of the three pages, published together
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
- **Economics Summits:** one entry per edition (Admin > Economics Summits). Step by step, for editors: [docs/summit-editor-guide.md](docs/summit-editor-guide.md). The box “On the website” beside the form says what is still missing and which warnings to look at.
  - *What it needs:* its number, its year, and something to read or see: an introduction, a person, session, result, recording, PDF or photograph. A linked photo album or publication counts only once it is published itself. Everything else is optional, so an old edition can be entered with what is known. Never guess a date, name or result.
  - *Order of work:* enter everybody once under People, then choose them by name in sessions, with their role there, and as judges of a competition. The winners in results are typed in as they were announced. Changing a person changes them everywhere in this Summit. Somebody who is still in a session cannot be lost unnoticed: publishing is refused until the place is corrected.
  - *People from an earlier Summit:* “Copy people from another Summit” makes independent copies, marked until you confirm their details. The earlier Summit never changes.
  - *Registration* has one source: none, this Summit, or a linked event. It never switches to another one by itself. A Summit that is postponed or cancelled offers no registration, and its linked event’s page shows neither registration nor “Join online”. The event itself is not changed: it keeps its link, status and dates.
  - *Links to events, albums and publications* never publish or change those. Withdrawing one of them removes it from the Summit's public content.
  - *Number and year* are used once each, also by drafts and by entries in the trash. Correcting the year of a published Summit is safe: its old address leads to the new one.
  - *Limits:* 120 people, 100 sessions, 20 competitions, 40 partners and 100 files. For many photographs, link photo albums.
  - *The page* of an edition is /summits/ and its year. It shows only parts that have content, and never says that something is missing. Status, registration and “Join online” follow the clock, also while a page is open. /summits/2020, /2022 and /2024 keep their notes until those editions are published, and show them again if one is withdrawn.
  - *The page /summits* is built from the published editions. The one that is happening leads it, otherwise the nearest one to come, otherwise the last one that took place; a postponed or cancelled one leads as long as it is news. Below stand all editions along the graph, the latest first. A year without an edition is never mentioned. When there are more than eight editions, a row of years stays under the navigation bar and marks the one being read. The introduction, the text about the Summit, its photograph and the milestones come from Admin > Summit Overview. Until an edition or those texts are published, the page only says that it is under development.
  - *The menu* under Events names the three latest published editions and “All editions”. It follows every publishing, withdrawal and corrected year by itself. Notes about 2020, 2022 and 2024 (`summitNotes` in `src/content/site.ts`) fill the places that are still free, until an edition with that year or number is published. A visitor who has the website open sees a new menu with the next full load of a page.
  - *A published event* that a published Summit is linked to says “Part of the …” and leads there. The link is only entered in the Summit.
  - *Speed:* closed parts of the page are laid out ahead in small pieces while the browser is idle (`components/summits/lay-out.ts`). Without it, the first change of day in a very large Bangla edition can hold a slow phone for 0.7 seconds.
  - *Links to one part:* every session and every person with details has an address of its own, such as /summits/2024#session-… (“Link to this session” in an open session).
  - *Preview* shows a signed-in administrator the last saved draft exactly as the page will look. The preview of the Summit Overview shows the texts as last saved, with the published editions only.
- **Resources:** one entry each (Admin > Resources) for Study Resources, Research and the Digital Library; “Where it belongs” decides which fields are shown. The introductions of the three pages are in Admin > Resource Pages and are always published together. The public pages do not use either yet.
  - *What it needs:* a title, a type, a short description, and a PDF or a link. If something is lost or not known, tick “Incomplete entry”: it stays a private draft.
  - *PDFs need confirmed rights.* Say first whether the Center may share a copy; with “not known”, no PDF can be added. That a file can be opened on the internet does not make it free to republish: link to the original instead. The record of a permission, the source and the notes are never public.
  - *Twice the same:* one PDF or one link belongs to one entry only, also among drafts and in the trash. Similar titles are only pointed out. A PDF may be used by a Summit or a publication as well.
  - *Moving an entry to another section* keeps everything that was entered. Fields that the new section does not use are hidden and never public, and come back if it is moved again.
  - *Restoring an old version* brings back exactly that version: what was filled in later is emptied, and a file that only the later version used is closed. The page address stays. If the answer about the rights to its PDF has changed since then, it comes back as a draft, and only publishing it opens the PDF again. The introductions in Resource Pages are restored in the same way.
  - *Links:* https is better. An http address is accepted for old websites, with a note in the editor, and is never changed by itself.
- **Videos and links to other websites:** these stay where they are. This website cannot protect them, change them or take them offline: unpublishing an edition removes only the link. Set a YouTube video to Public or Unlisted with embedding allowed, and a Google Drive file to “Anyone with the link”. For a file that may have to be withdrawn, upload the PDF here instead.
- **PDF links:** a PDF opens through a temporary link: one hour for the PDF of a published volume, Digest edition or resource, so that a long one keeps loading while it is read, and five minutes for everything else. Taking a PDF offline stops new links at once, but a link already given out works until its time is over.
- **Before launch:** once every section is published, follow the note at the top of `src/content/sample-homepage.ts` to remove the samples and the Unsplash images.
- **Logo:** `src/components/ui/logo.tsx` draws a placeholder seal. Swap in the official mark.
- **Colours:** change the hex values in the `@theme` block in `src/app/globals.css`.

## Before updating Payload

`payload`, all `@payloadcms/*` packages and the MongoDB adapter are pinned to one exact version, 3.97.0. Update them together, on a branch, and never as a side effect of something else.

**Why this needs care.** Payload saves one file at a time, with 8 or 9 database requests each, and MongoDB ends a transaction after 60 seconds. `src/cms/grouped-files.ts` therefore lets Payload update every file as usual, with its hooks, checks and versions, but reads and writes for all files together. That relies on parts of Payload that are not a public interface:

| Relied on | Where to look in the new version |
|---|---|
| An update by ID reads with `db.findOne` and `db.findVersions`, and writes with `db.updateOne`, `db.createVersion`, `db.deleteVersions` and `db.deleteMany` (edit locks) | `payload/dist/collections/operations/updateByID.js`, `operations/utilities/update.js`, `versions/saveVersion.js`, `versions/enforceMaxVersions.js`, `versions/getLatestCollectionVersion.js` |
| The adapter has `collections` and `versions` (Mongoose models with `bulkWrite`) and `sessions` (open transactions by ID) | `@payloadcms/db-mongodb/dist/index.js`, `utilities/getSession.js`, `transactions/` |
| A version has `parent`, `latest`, `autosave`, `version`, `createdAt`, `updatedAt`, and exactly one version of a file is `latest` | `@payloadcms/db-mongodb/dist/createVersion.js`, `updateOne.js` |
| Media and Documents have only plain fields: text, choice, date, number, checkbox. No lists, relationships, formatted text or translations | `src/collections/media.ts`, `src/collections/documents.ts`, `src/cms/library-files.ts` |

Also relying on Payload’s insides: `src/cms/after-commit.ts` (wraps `commitTransaction` and `rollbackTransaction`), `src/cms/form-limits.ts` (recognises the message “Multipart limit has been reached”), `src/admin/form-size.tsx` (the server function named `form-state`) and `src/admin/open-form.tsx` (asks `form-state` again when a row was added or removed before the answer came, because Payload puts answers into the form by the position of each row; relies on the arguments `formState`, `schemaPath`, `id`, `data` and `renderAllFields`). If Payload corrects this itself, `open-form.tsx` can go. To check: with slow answers, add a row and remove the last two rows quickly in any list, save, and look at what is stored.

**What happens if something no longer fits.** Files are then saved one at a time, in the same transaction, and the server’s log says once: “Files are published one at a time, which is slow for many files”. This is safe, but with a distant database about 40 files are again the limit. Without an open transaction nothing is saved. A changed *meaning* of the same request is not noticed while running. Only the comparison below finds it, so do not skip it.

**Checks before the update is merged:**

1. Read the release notes for changes to versions, drafts, transactions, uploads and the MongoDB adapter, and compare the files in the table.
2. `npm run lint` and `npm run build`.
3. In the testing workspace (`../testing-workspace`, not part of this repository; its README has the commands under “Grouped publishing”): the comparison of old and new method for every content type, the failures, the simultaneous changes, and leaving the group halfway. All must say `fails 0`.
4. The full regression there.
5. In a local copy, publish and unpublish an album of 40 photographs, and look for the warning in the log. There must be none.
6. Save an entry of more than 1 MB in the admin: the notice must say that it was not saved, and the text must still be in the editor.

Do the same after adding a field or a hook to Media or Documents, and after an update of `mongoose` or `mongodb`. After an update of Next.js, steps 2, 4 and 6 are enough.

### How large things can be

| What | Limit | Set in |
|---|---|---|
| All text of one entry, saved in the admin (Save Draft, Publish) | 1 MB | Payload’s own limit for a form field |
| The check of a form while someone edits it, which holds the text two to five times | 4 MB | `src/cms/form-limits.ts` |
| Image, PDF | 10 MB, 50 MB | `src/cms/uploads.ts` |

The first one decides how much an entry can hold. The largest possible Summit in Bangla (120 people, 100 sessions) uses 503 KB of it, and 1.9 MB of the second when its form is checked.

Next.js knows one limit for the second row, for the whole website. So it also reads up to 4 MB, instead of 1 MB, of a form that a stranger posts to any page, and then refuses it. The API has no limit of its own for JSON. At launch, let the hosting or the proxy in front of the website limit the size and number of requests of visitors.
