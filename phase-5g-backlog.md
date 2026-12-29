# Phase 5G technical backlog

Known issues that are still open. None of them is fully fixed yet. They were found by testing, and stay in test reports as outstanding until they are.

| Issue | Where | Measured | Possible fix |
|---|---|---|---|
| **Small label contrast.** The label above page titles (“About ESCDU”) is below the 4.5:1 that WCAG 2.2 AA asks for small text. | `Eyebrow` in `src/components/ui/section-heading.tsx`, used on many pages. Other small text in `text-charcoal/60`, such as photograph captions, has the same colour. | About 4.2:1 on the darkest part of the ivory background | `text-charcoal/65`, as on the About page’s captions. Changes approved pages slightly, so it needs approval. |
| **The committee group photograph moves the page when it loads.** No space is reserved for it. | `src/components/committee/directory.tsx` (`w-auto` with `max-h-[80vh]`) | Height 0 to 630 pixels at 1440 wide; layout shift 0.44 on a slow connection | `widthWithin` from `src/components/about/section.tsx`. No visible change once loaded. |
| **The footer moves when its heading font arrives.** | Footer, on every page | Layout shift 0.36 at 1440 wide on a slow connection, when the visitor is already at the footer; none at 390 | A closer fallback font size, or loading that font earlier |
| **Resized copies of withdrawn photographs stay available.** Next.js renews a cached copy each time it is requested, so there is no fixed end. | The server’s image cache | Seen in Phases 4B and 4F | Clear the image cache when a photograph is withdrawn; depends on the hosting |
| **Buttons turn grey after publishing is refused.** “Save Draft” then waits for another edit. | Payload 3.97 itself. Corrected in the ESC Blog and the Monthly Digest (`useSaveAfterRefusal` in `src/admin/fields/use-refused.ts`), not in the other editors | After every refused publish of an existing entry | Call the same function in the other editors |
| **A refusal does not always give its reason.** The notice names only the field, for example “Volume”. The reason is not shown at the field when a draft is refused, or once another tab is opened. | Payload 3.97 itself. Corrected in the Monthly Digest (`src/cms/refusal.ts`), not in the other editors | Every refusal of a draft, such as a second entry for the same volume | Use `refusal` in the other collections |
| **A page can stay old for a moment after publishing.** Only if someone reloads it without pause at that very moment. | Next.js’s page cache; not specific to one kind of content | 45 of 2,800 publications under constant requests, for about 60 to 80 milliseconds, then correct by itself. The same before and after Phase 5C-2. | None needed unless it is ever seen to last |
| **Large titles can lose a pixel or two at the end of a word**, as in the “g” of “ESC Blog”. | `RevealWords` in `src/components/motion/kinetic-text.tsx`, used for page titles | 1 to 2 pixels at 1440 wide | A little space inside the mask. Touches approved titles, so it needs approval. |
| **Visitors can send large requests.** The server reads a form posted to any page up to 4 MB (1 MB before Phase 5D-3a) and JSON sent to the login without any limit, then refuses them. | Next.js has one limit for the whole website, Payload none for JSON | 200 requests of 3.8 MB, 20 at a time: 2.2 s for the forms, 3.4 s for the login; a login request of 25 MB is read as well | Limit size and rate in front of the website, once the hosting is chosen. |
| **Typing is slower in the very largest Summit.** With 120 people and 100 sessions, each key in a session takes a noticeable moment. | Payload 3.97 itself: the heading of each row reads the whole form after every key. Ordinary and large editions are not affected, and no letter is lost. | At every maximum at once about 0.22 s per key, or 0.45 s behind when typing without a pause (a key every 60 ms). With 60 people and 40 sessions 0.06 s; with a real programme 0.02 s | None without replacing Payload's lists of rows |

## When the final domain is known

- `metadataBase`, so that canonical addresses and sharing images carry the domain. Until then the sharing image uses the address the server believes it has.
- The structured data of Blog articles (`src/app/(site)/blog/[slug]/page.tsx`) leaves out the article's address and image on purpose. Add both. The same goes for the address of a Digest edition (`src/app/(site)/monthly-digest/[slug]/page.tsx`), and for the address and image of a Summit (`src/app/(site)/summits/[year]/page.tsx`).
- A sitemap. It should include `/summits`, every published `/blog/[slug]` and `/monthly-digest/[slug]`, and every published `/summits/[year]`.

Layout shifts of 0.1 or less count as good (Core Web Vitals).
