# ESCDU Website: Production Readiness Audit

**Date:** 24 December 2026
**Scope:** `D:\Projects\ESCDU\esc-du-web`, read-only audit. This report is the only file added to the project.

How to read the findings:

- **[Verified]**: seen in the code, or measured by running the project's own checks.
- **[External]**: read from the npm registry, published package code or vendor documentation on the audit date. It can change.
- **[Assumption]**: not proven here; needs a test or your confirmation.

---

## 1. Summary

The homepage is well built, but it is the only finished page. All content is hard-coded, most of it is placeholder, and there is no CMS, database, or publishing workflow yet.

**The codebase can take Payload CMS 3 inside the existing app without a redesign.** Four things should be settled first:

| # | Issue | Why it matters |
|---|---|---|
| 1 | **The project has no Git commits.** | There is no restore point for the approved design. |
| 2 | **Node 24.12.0 is too old for current Payload 3.** It asks for `^22.23.5`, `^24.22.3` or `>=26.13.1`. | Payload is not supported on this computer's Node version. |
| 3 | **Next.js Cache Components is on, and Payload 3 does not guarantee full compatibility with it.** | An open Payload 3 bug can crash the admin panel in development with this setting. |
| 4 | **The root layout wraps every route.** | The admin panel would inherit the site's navbar, footer, smooth scrolling and page transition unless routes are regrouped. |

### Check results [Verified]

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass |
| ESLint | Pass |
| Production build | Pass; all 7 pages are static |
| Known dependency vulnerabilities (`npm audit`) | 0 |
| Production server | 7 pages return 200; an unknown URL returns 404 |
| `/robots.txt`, `/sitemap.xml`, `/admin` | 404 (not built) |

The build only wrote to the Git-ignored `.next` folder. File hashes confirmed that no project file changed. I did not test in browsers or on phones, or run Lighthouse, during this audit.

---

## 2. Existing architecture [Verified]

### Versions

| Package | Installed | Note |
|---|---|---|
| Next.js | 16.5.0 | 16.5.3 available |
| React / React DOM | 19.3.1 | |
| TypeScript | 5.9.3 | strict mode on |
| Tailwind CSS | 4.3.3 | through a Turbopack loader rule; no PostCSS config |
| GSAP / `@gsap/react` | 3.15.1 / ^2.1.2 | scroll timelines |
| Motion | 15.0.1 | entrances, hover, layout animation |
| Lenis | 1.3.30 | smooth scrolling |
| ESLint | 10.16.0 | |
| Node / npm | 24.12.0 / 11.6.2 | `@types/node` is still v20 |

### Structure

```text
src/
  app/          layout, homepage, page transition, 6 placeholder pages, globals.css
  components/
    hero/       canvas graph
    journey/    the scroll-drawn "thread"
    layout/     navbar, footer, smooth scroll, page placeholder
    motion/     reusable animation pieces
    sections/   the 8 homepage sections
    ui/         buttons, carousel, headings, logo, cards
  content/
    site.ts     all structured content, with TypeScript types
  lib/          GSAP setup, hero state, smooth-scroll holder
public/brand/   3 logo files
```

- 4,855 lines of source; 21 of 37 component/page files are client components.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, and allows remote images only from `images.unsplash.com`.
- Colors, fonts and easing are central tokens in `globals.css`.
- **Git:** branch `main`, remote `ESCDU/esc-du-web`, **no commits**; every file is untracked.

### Strengths to keep

- Content types were already designed to be replaced by CMS data.
- Section components are separate and reusable.
- Reduced motion is handled in most places, and the hero canvas pauses when off-screen.
- The carousel supports touch, mouse, keyboard and screen-reader labels.

---

## 3. Implementation status [Verified]

| Area | Status |
|---|---|
| Theme, typography, animation system | Done |
| Navbar, mobile menu, footer | Done; contact data is placeholder |
| Homepage: 8 sections | Design done; content mostly placeholder |
| About, Events, Publications, Gallery, Resources, Contact | "Under development" placeholders |
| Event, publication, article detail pages | Missing |
| Full committee page | Missing |
| Payload, MongoDB, Cloudinary | Not started |
| Admin login, drafts, preview | Not started |
| Contact form and email | Missing |
| SEO beyond titles and descriptions | Missing |
| Automated tests, CI, deployment setup | Missing |

### Static content to move into Payload

| Content | Now | Future home |
|---|---|---|
| Events | 5 samples with invented dates; `upcoming`/`past` typed by hand | `events` collection; status worked out from the date |
| Committee | 8 × "Member Name" | `committee-members` collection, with session |
| Publications | CETPAR and BSDED with placeholder entries; covers drawn in CSS | `publications` and `publication-issues` collections |
| Gallery | 6 Unsplash photos | `gallery-items` collection |
| Activities | 4 placeholder items, Unsplash photos | `activities` collection |
| Resources, blog/news | No data model | `resources` and `posts` collections |
| Contact details, social links | Placeholder email and phone; every social link is `#` | `site-settings` global |
| Hero lead, intro, mission | Partly placeholder | `homepage` global |
| Section headings and descriptions | Several are **written directly inside components**, not in `site.ts` | `homepage` global, or kept in code |

Navigation, animation settings and the economic-terms word field should stay in code. The word field pairs 16 terms with 16 fixed positions, so a different number of terms would break the layout.

---

## 4. Missing features for production

**Needed for launch**

- Payload admin, database, media storage, draft/publish and preview
- Real pages for all six menu items, plus event and publication detail pages
- Official content, replacing sample events, "Member Name" and Unsplash photos
- `sitemap.xml`, `robots.txt`, canonical URLs, social sharing images, `metadataBase`
- Branded 404 and error pages
- Security headers, error monitoring, backups and a tested restore
- Redirects from important old Weebly URLs, if the domain is kept

**Can follow later**

- Site search, analytics, newsletter, structured data for events and articles
- Selected historical posts from the Weebly archive

---

## 5. Technical risks

### High

**H1. No commits [Verified].** A mistaken edit or disk failure could lose the approved design. Make a baseline commit before any integration work.

**H2. Node version [Verified + External].** Upgrade local Node, then pin the same supported version for local work, CI and hosting. Payload 3.97.0's other published requirements accept this project's Next.js 16.5.0 and React 19.3.1.

**H3. Cache Components with Payload 3 [External].**

- Payload's 3.x documentation says the two can run together, but full compatibility is not guaranteed.
- Issue [#19954](https://github.com/payloadcms/payload/issues/19954) reports "Maximum update depth exceeded" when opening documents in development. It is open, and I confirmed the cause it names is still in the published 3.97.0 code.
- A fix for 3.x is open but was not merged when checked ([#20435](https://github.com/payloadcms/payload/pull/20435)). Fuller support appears to be in Payload 4, which is still beta.

*Recommendation:* turn off `cacheComponents` and `partialPrefetching` while on Payload 3. Today only one small function uses the feature: the footer's copyright year. Pages can stay static and be refreshed when content is published. This should not change the design, but navigation and animations need retesting.

**H4. Shared root layout [Verified].** The site needs a `(frontend)` route group and Payload a `(payload)` group, each with its own root layout. Public URLs stay the same.

**H5. Draft leaks [External].** Payload does not hide drafts from its API automatically; access rules must do it. Its server-side Local API also skips access rules by default. Every public query must enforce both rules, with an automated test.

### Medium

**M1. Components import content directly [Verified].** For example, `events.tsx` and `activities.tsx` are client components that import `site.ts`. They need to receive data as props from server components. The markup and animation can stay.

**M2. Empty and variable content [Verified].** The layouts assume tidy sample data. With no items, the carousel would show "01 / 00". Long titles, missing photos, a single event and many activities all need handling. The Activities section's horizontal scroll gets longer with every item, so set a homepage limit.

**M3. Cloudinary adapter [External].** I found no official Payload Cloudinary adapter. The best candidate is the community package `payload-cloudinary` 2.4.0:

- It accepts Payload `^3.85.0`, supports direct browser uploads, and requires a login for upload signatures by default.
- It is a third-party dependency, so pin its version and test upload, replace, delete and PDF handling before relying on it.
- The fallback is a small custom adapter on Payload's official `plugin-cloud-storage`.

**M4. Upload limits [External].**

- Vercel Functions accept 4.5 MB per request by default; direct-to-Cloudinary uploads avoid this.
- Cloudinary's free tier lists 10 MB maximums for image and raw files, and blocks PDF delivery until it is enabled in security settings. Journal PDFs may exceed 10 MB.

**M5. Autosave [External].** An open Payload issue reports duplicate drafts with autosave on Vercel and recent Next.js versions ([#15893](https://github.com/payloadcms/payload/issues/15893)). Start with manual "Save draft" and add autosave only after testing.

**M6. JavaScript size [Verified].** The homepage's first load is about **265 KB gzipped (800 KB raw)**, and even placeholder pages load about **247 KB**. GSAP, Motion and Lenis load on every page. Homepage HTML is 312 KB uncompressed. Measure on a mid-range phone before optimizing; do not remove approved animations on size alone.

**M7. Text contrast [Verified by calculation].** Some small text falls below the 4.5:1 WCAG AA guideline: 50% charcoal on ivory is about 3.2:1, and crimson on ivory about 3.8:1. Backgrounds with gradients vary. Fixing this changes approved colors slightly, so it needs your approval.

**M8. Bengali text [Verified].** Only Latin fonts are loaded, while the recovered archive contains Bengali. It would fall back to whatever font the visitor's device has.

### Low

- `ScrollHighlight` does not check the reduced-motion setting, unlike the other scroll effects. [Verified]
- The preloaded logo images request 1920 px and 3840 px versions for a logo shown about 48 px high. [Verified]
- `.gitignore` excludes all `.env*` files, so a safe `.env.example` needs an exception. [Verified]
- The README describes the project as "v0.1: homepage only". There are no `test` or `typecheck` scripts. [Verified]
- Payload pages and the site's Tailwind loader rule have not been built together. [Assumption: compatible]

---

## 6. Recommended architecture

```text
              One Next.js application
   ┌───────────────────┬─────────────────────┐
   │ (frontend)        │ (payload)           │
   │ existing design   │ /admin and /api     │
   └─────────┬─────────┴──────────┬──────────┘
             │ published only     │ Super Admin
             ▼                    ▼
        src/lib/cms ───────► Payload 3 ───► MongoDB Atlas (content)
                                  │
                                  └───────► Cloudinary (images, PDFs)
```

### Folder changes

```text
src/app/(frontend)/   current layout, template, pages and globals.css, moved
src/app/(payload)/    Payload's admin and API routes
src/payload.config.ts
src/collections/      one file per content type
src/globals/          site settings, homepage
src/lib/cms/          public queries that return the existing site.ts types
```

### Protecting the frontend

1. `src/lib/cms` converts Payload records into the types the components already use.
2. Server components fetch the data and pass it to the existing sections as props.
3. Sections are switched one at a time, with before/after screenshots at desktop and mobile sizes.
4. Placeholder content must never appear in production as a silent fallback. An empty section shows an approved empty state or is hidden.

### One Super Admin

Hiding the "Create" button is not enough. Use several layers:

- One `users` collection, with no role field and no public registration
- Creating and deleting users denied in access rules
- A fixed, uniquely indexed field, so the **database itself** rejects a second account
- The account created by a one-time setup step **before** the site is public, because Payload offers a "create first user" screen while no user exists
- Login attempt limits, secure cookies and a strong unique password
- Password-reset email plus a documented recovery procedure, since no second admin can restore access

One account also means no record of *which person* made a change, and credentials must be handed over when the committee changes. Use an organization-owned email address.

### Draft and publish

- Enable drafts on all public content and on both globals.
- Visitors get published records only. Editing a published item saves a draft, and the live version stays until **Publish**.
- Publishing and unpublishing refresh the affected pages.
- Preview uses Next.js Draft Mode, available only to the logged-in admin.
- **Limit:** media files are not covered by drafts. A Cloudinary file can be opened by anyone who has its URL, even if the post is unpublished. Do not upload confidential files.

### MongoDB Atlas

- Separate databases and database users for development and production, with least-privilege access.
- A region close to the hosting region.
- Restrict network access where the host allows it. Hosts with changing IP addresses may require broad access, making strong credentials essential.
- The free tier has 512 MB of storage. Current documentation describes free-cluster backups as a **private preview**, so do not rely on them. Use a tier with standard backups, or scheduled exports, and test a restore.

### Cloudinary

- Uploads happen only through Payload's Media collection, and the API secret stays on the server.
- Require alt text; restrict file types and sizes; use separate development and production folders.
- Allow only this account's path on `res.cloudinary.com` in `next.config.ts`, and remove Unsplash at launch.
- Choose either Cloudinary or Next.js to resize images, so they are not processed twice.

### Environment variables

`DATABASE_URI`, `PAYLOAD_SECRET`, `NEXT_PUBLIC_SITE_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `PREVIEW_SECRET` and email credentials. Real values belong in local `.env` files and the host's settings, never in Git.

---

## 7. Suggested implementation sequence

| Phase | Work | Finished when |
|---|---|---|
| **0. Safety** | Baseline commit, supported Node, baseline screenshots | The current site can be restored exactly |
| **1. Trial on a branch** | Route groups, caching decision, Payload, development database, Cloudinary upload | Site looks unchanged; admin works; image and PDF uploads work in a production build |
| **2. Security and publishing** | Single admin, drafts, access rules, preview, page refresh | Tests prove that a second user is rejected and drafts stay hidden |
| **3. Content models** | Media, settings, events, committee, publications, gallery, then posts | The admin can manage every type |
| **4. Homepage connection** | Replace static data one section at a time | Screenshots match the approved design |
| **5. Inner pages** | Listing and detail pages in the existing design language | No "under development" pages remain |
| **6. Launch preparation** | SEO, contact form, accessibility, performance, backups, monitoring, redirects | Launch checklist passes on a staging site |
| **7. Launch, then migration** | Domain switch, then selected Weebly content | Official content live and restore tested |

Phase 1 is the decision point. If the trial shows a serious incompatibility, it can be dropped without affecting the current site.

---

## 8. Decisions that need your approval

**Before Phase 1**

1. **Baseline commit:** May I commit the current project as the restore point, and push it to the existing GitHub repository? *Recommended: yes to both.*
2. **Node upgrade:** May this computer's Node be upgraded to a version Payload supports? *Recommended: a current Node 24 release.*
3. **Caching:** May Cache Components be turned off while the site uses Payload 3? *Recommended: yes.*
4. **Cloudinary adapter:** Is the community `payload-cloudinary` package acceptable after testing? *Recommended: yes, with the custom adapter as fallback.*

**Before launch**

5. **Hosting:** Where will the site run? This audit assumes Vercel or similar. Vercel's free Hobby plan is limited to personal, non-commercial use, so confirm eligibility for an organization or budget for a paid plan.
6. **Budget:** Are paid Atlas and Cloudinary tiers possible, mainly for backups and PDFs over 10 MB?
7. **Accounts and domain:** Which organization-owned email will own the admin, Atlas, Cloudinary, hosting and domain accounts? Which domain will be used?
8. **Launch pages:** Are all six inner pages required on day one? Is a blog/news section needed, given that it is not in the menu?
9. **Contact page:** A form with email delivery, or contact details only?
10. **Bengali:** Will Bengali content be published? If so, a matching font needs your approval.
11. **Contrast:** May small-text colors be adjusted slightly for readability?
12. **Official content:** Who will supply and approve the mission statement, committee list, photos, contact details and event data?

---

## 9. Not verified

- Payload, Atlas and Cloudinary working together in this project; nothing was installed.
- Real-device performance, cross-browser behavior and a full accessibility review.
- Access to the GitHub remote, or to any Atlas, Cloudinary, hosting or domain account.
- Current vendor prices. Confirm plan limits before purchase.

**Vendor sources:** [Payload 3 installation requirements](https://github.com/payloadcms/payload/blob/3.x/docs/getting-started/installation.mdx) · [Payload drafts](https://github.com/payloadcms/payload/blob/3.x/docs/versions/drafts.mdx) · [payload-cloudinary](https://github.com/syedmuzamilm/payload-cloudinary) · [Vercel request limits](https://vercel.com/docs/errors/FUNCTION_PAYLOAD_TOO_LARGE) · [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines) · [Atlas free-tier limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) · [Atlas free-cluster backup](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/) · [Cloudinary pricing](https://cloudinary.com/pricing) · [Cloudinary PDF delivery](https://cloudinary.com/documentation/ts_how_to_upload_manage_and_deliver_pdf_files)
