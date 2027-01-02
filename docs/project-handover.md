# Project handover

For the next developer, or an AI coding assistant, who continues this website without having seen its making. State of 1 January 2027, after Checkpoint E.

Read in this order: this page, the [README](../README.md) (every file and every kind of content), then the guide for your task:
[launch checklist](launch-checklist.md) · [deployment](deployment-guide.md) · [backup and recovery](backup-and-recovery.md) · [admin guide](admin-guide.md) · [Summit guide](summit-editor-guide.md) · [migration of old content](content-migration-guide.md) · [known issues](../phase-5g-backlog.md)

## 1. Purpose and state

The public website of the Economics Study Center, University of Dhaka, and the admin in which its committee edits it. One Next.js application contains both.

- **Done:** all public pages, the admin for all content, publishing, files, search engine data, security, backup tools.
- **Not done:** it has never been deployed, and no historical content is entered. The homepage shows samples until its parts are published.
- **The public design and the look of the admin are approved.** Do not change them without the client's word.

## 2. Stack

Exact versions, from `package-lock.json`:

| | Version | |
|---|---|---|
| Node.js | 24.x, at least 24.22.3 | `engines` in `package.json` |
| Next.js | 16.5.0 | App Router. Cache Components are **off**: do not turn them on, the whole caching and publishing logic was built and tested without them |
| React | 19.3.1 | |
| Payload | 3.97.0, all `@payloadcms/*` packages the same | The admin and API, inside Next.js |
| TypeScript | 5.9.3 | |
| Tailwind CSS | 4.3.3 | Design tokens in `src/app/globals.css` |
| Motion, GSAP, Lenis | 15.0.1, 3.15.1, 1.3.30 | Animation and scrolling |
| MongoDB | Atlas, or a local **replica set** | Transactions do not work without a replica set |
| Cloudinary | 2.12.1 (package) | Images |
| Supabase Storage | S3 interface | PDFs |

Next.js 16 differs from what older documentation and AI assistants know. Read `node_modules/next/dist/docs/` first, as [AGENTS.md](../AGENTS.md) asks.

## 3. Start working

```bash
npm ci
cp .env.example .env.local   # then fill it in
npm run dev
```

Needed at least: `DATABASE_URI` and `PAYLOAD_SECRET` (32 characters or more). Without the storage settings everything runs except uploads. All settings are explained in the [deployment guide](deployment-guide.md), section 2; `SITE_URL` stays out on your computer.

> **The existing `.env.local` leads to the real database.** Whatever you save in the local admin is real. Make a development database before you do anything else, and never run a test against the real one.

On an empty development database, `/admin` offers to create the one administrator. A production server never does.

Before each commit: `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`. After a change of fields: `npm run generate:types`; after a new admin component: `npm run generate:importmap`.

## 4. How it fits together

```
Visitor ──> Next.js page (ready-made, kept in the page cache)
                └─ src/lib/cms/queries.ts ── Payload Local API ──> MongoDB
Editor ───> /admin (Payload) ── save ──> hooks in src/cms ──> MongoDB, one transaction
                                              └─ after the commit: refresh pages, remove picture copies
Files ────> browser sends directly to Cloudinary or Supabase with a signed permission
            visitor reads through /api/media/file/… and /api/documents/file/…
```

| Folder | Holds |
|---|---|
| `src/app/(site)` | Public pages. `src/app/(payload)` is the admin and its API |
| `src/collections`, `src/globals` | Fields and rules of each kind of content |
| `src/cms` | What all content shares: access, publishing, files, restoring, checks |
| `src/content` | Lists of choices, fixed texts and rules used by both sides |
| `src/lib/cms` | Everything public pages read, sharing data, sitemap |
| `src/components` | Public interface. `src/admin` is ours inside Payload's interface: `texts.ts` holds our wording of Payload's texts, `src/app/(payload)/admin-theme.css` the colours, menu and dashboard, `admin-interface.css` the lists, editors and dialogs. `src/cms/plain-form.ts` names fields without a label and adds the section list that phones show instead of tabs. Look at both files after an update of Payload, because they use its class names |
| `scripts` | Command line tools, see `package.json` |

### Content and where it appears

| Content | Kind | Public address |
|---|---|---|
| `announcements` | Collection | `/announcements`, `/announcements/[slug]` |
| `events` | Collection | `/events`, `/events/[slug]`, homepage |
| `summits` | Collection | `/summits/[year]`; `summit-overview` (global) for `/summits` |
| `blog` | Collection | `/blog`, `/blog/[slug]`, search data `/blog/index.json` |
| `publications` | Collection | `/publications/[series]/[issue]`; `publication-series` (global) for the texts, `publication-feed` for the homepage switch |
| `monthly-digest` | Collection | `/monthly-digest`, `/monthly-digest/[slug]` |
| `resources` | Collection | `/resources`, `/research`, `/research/[slug]`, `/digital-library`; `resource-pages` (global) for the introductions. `/resources/list` and `/resources/where` serve the search and moved entries |
| `books` | Collection | `/book-archive`, `/book-archive/[discipline]`, `/book-archive/books/[slug]`, `/book-archive/index.json`; `book-archive` (global) for the introductions |
| `committees` | Collection | `/executive-committee`, `/hall-of-fame`, `/hall-of-fame/[session]`, homepage; `current-committee` (global, hidden) says who is in office |
| `albums` | Collection | `/gallery`, `/gallery/[slug]` |
| `homepage`, `homepage-events` | Globals | `/` |
| `about`, `fairwork-pledge` | Globals | `/about`, `/fairwork-pledge` |
| `site-settings` | Global | `/contact` and the foot of every page |
| `media`, `documents` | Collections | Images and PDFs, shown by whatever uses them |
| `users` | Collection | The one administrator |

Also: `/health`, `/preview`, `/robots.txt`, `/sitemap.xml`.

## 5. Rules that must survive every change

**Access** (`src/cms/access.ts`, `src/collections/users.ts`)
- There is exactly one administrator. Nobody can register.
- Public code reads with `overrideAccess: false`, so that a draft can never slip out.
- Drafts are seen only through `/preview`, which checks the sign-in. GraphQL is off.
- `csrf` accepts a sign-in only from the website's own address.

**Publishing** (`src/cms/publishing.ts`, `src/cms/grouped-files.ts`)
- Publishing a page also publishes its files. Withdrawing it withdraws the files that nothing else uses. All in one database transaction: a failed save changes nothing.
- Nothing outside the database happens before the commit. Use `afterCommit` (`src/cms/after-commit.ts`) for anything that cannot be undone.
- Never repeat a group of writes of which some may have succeeded. Two saves at the same time: one gets a message and tries again.
- A global that is live cannot be taken offline, except those marked `withdrawable`.

**Files** (`src/cms/photo-copies.ts`, `src/cms/documents-storage.ts`, `src/cms/uploads.ts`)
- Storage is private. The website checks each request, then sends the image, or a temporary address for the PDF (one hour for publications, Digest and resources, else five minutes).
- A photograph's address carries a signature, and a new one each time it is published. Addresses that no page has made are refused. A withdrawn photograph becomes a pale empty picture.
- Files are replaced by uploading a new one, never in place.

**Restoring** (`src/cms/exact-restore.ts`)
- A restored version is exactly what it was, also where fields were empty. A version that breaks today's rules comes back as a draft. Payload's own restore endpoints are replaced.

**Page cache**
- Every page is stored until something is published. Then the whole website is marked old, and again after ten seconds, for pages that were being built at that moment. Pages that depend on the time are also rebuilt each hour.
- Resized images are kept for 24 hours (`next.config.ts`). Do not raise it: withdrawn photographs would stay visible longer.

## 6. Limits of the frameworks

- Payload's autosave is not used. A draft is saved when the editor asks for it, and the publishing code expects that.
- The Local API's `restoreVersion` ignores `draft` in 3.97; we call what it wraps.
- Saves and restores rely on some of Payload's internals. Each is listed under “Before updating Payload” in the [README](../README.md), with what to test.
- Next.js has one size limit for all forms, 4 MB (`src/cms/form-limits.ts`).
- Next.js cannot remove a single resized image by itself. On Vercel we ask for it; elsewhere a copy lasts a day.
- What editors and visitors can still notice is in [phase-5g-backlog.md](../phase-5g-backlog.md).

## 7. Decisions, and why

| Decision | Reason |
|---|---|
| Payload inside Next.js, not a separate service | One free deployment, one language |
| Images at Cloudinary, PDFs at Supabase | Both have a free plan without a payment method. Supabase takes PDFs of up to 50 MB and keeps them private |
| Files sent directly from the browser | Vercel refuses requests above 4.5 MB |
| One administrator | The client's wish. More people need roles first: every rule assumes one |
| The old domain escdu.org is refused | It belongs to somebody else |
| Videos stay on YouTube and load after Play | No storage; no cookies before |
| No email service | Nobody has an account yet. A tool sets a new password |
| Prices of books disappear after 90 days | An old price is worse than none |
| Free plans only | The client's wish. It has consequences: section 1 of the deployment guide |

## 8. Adding a kind of content

The simplest example is `src/collections/announcements.ts`.

1. Define the fields and wrap the configuration in `publishable(…)`. With a page that has many files, use the grouped way, as `albums.ts` does.
2. Use the ready-made fields in `src/cms/fields.ts` and the checks in `src/cms/validate.ts`. Give `read` the same access rule as the others.
3. Add it to `src/payload.config.ts`, and to the dashboard in `src/admin/dashboard`.
4. `npm run generate:types` and `npm run generate:importmap`.
5. Read it only in `src/lib/cms/queries.ts`, with `overrideAccess: false`.
6. Add the pages, with `lib/cms/share.ts` for canonical address and sharing data, and `lib/cms/sitemap.ts`.
7. Add its preview to `src/app/preview/route.ts`.
8. Photographs get their address from `photoAddress` in `src/cms/photo-copies.ts`. Any other address is refused.
9. Test: a draft is not public; publishing and withdrawing take the files along; a file that two entries share stays; a refused save changes nothing; restoring; the page is fresh at once.

A new field should be optional. Before renaming or removing one, make a backup and write a migration: MongoDB keeps the old data, and nothing renames it for you.

## 9. Testing

The tests are not in this repository. They are in `testing-workspace` beside it, with their own README, because they need browsers, a local database and about a hundred scripts. **Copy that folder somewhere safe**, without the parts its README calls replaceable. The one command for everything is `node run-all.mjs`.

They use a local MongoDB and never the real one. The few that need storage use the folder `escdu-test` and the bucket `escdu-documents-test` only.

Without the workspace, do by hand what section 5 of the [deployment guide](deployment-guide.md) lists.

## 10. How to continue

1. What blocks the launch is in the [launch checklist](launch-checklist.md). Most of it is not code.
2. Work on a branch. Make one change at a time, and run the suites that belong to it.
3. Tell an AI assistant to read this page first, and never give it the real `.env.local`.

### Technical debt, most important first

1. Development and production share one database, until somebody separates them.
2. The samples on the homepage, the switches for them and the Unsplash address in `next.config.ts` go once the real content is there.
3. Each update of Payload needs the tests in “Before updating Payload”. Do not update Next.js and Payload together.
4. `npm audit` names seven packages (1 January 2027): `happy-dom` with the two Payload packages that bring it, `dompurify` with `monaco-editor`, and `minimatch` with a part of it. None is reached by visitors: the first is not in the build, the second belongs to a code editor that the admin does not use, the third to ESLint. Never run `npm audit fix --force`: it would put an old version of a Payload package beside the others. Wait for a Payload update.
5. Tests do not run by themselves on GitHub.
6. The whole website is refreshed after each publication. That is simple and safe; with thousands of pages it would be wasteful.
7. Names of some controls in Payload's own interface are missing for screen readers.
