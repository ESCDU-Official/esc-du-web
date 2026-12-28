# Phase 5G technical backlog

Known issues that are still open. None of them is fixed yet. They were found by testing, and stay in test reports as outstanding until they are.

| Issue | Where | Measured | Possible fix |
|---|---|---|---|
| **Small label contrast.** The label above page titles (“About ESCDU”) is below the 4.5:1 that WCAG 2.2 AA asks for small text. | `Eyebrow` in `src/components/ui/section-heading.tsx`, used on many pages. Other small text in `text-charcoal/60`, such as photograph captions, has the same colour. | About 4.2:1 on the darkest part of the ivory background | `text-charcoal/65`, as on the About page’s captions. Changes approved pages slightly, so it needs approval. |
| **The committee group photograph moves the page when it loads.** No space is reserved for it. | `src/components/committee/directory.tsx` (`w-auto` with `max-h-[80vh]`) | Height 0 to 630 pixels at 1440 wide; layout shift 0.44 on a slow connection | `widthWithin` from `src/components/about/section.tsx`. No visible change once loaded. |
| **The footer moves when its heading font arrives.** | Footer, on every page | Layout shift 0.36 at 1440 wide on a slow connection, when the visitor is already at the footer; none at 390 | A closer fallback font size, or loading that font earlier |
| **Resized copies of withdrawn photographs stay available.** Next.js renews a cached copy each time it is requested, so there is no fixed end. | The server’s image cache | Seen in Phases 4B and 4F | Clear the image cache when a photograph is withdrawn; depends on the hosting |
| **A new row can stay empty in the editor.** If “Add” is pressed at the moment the server answers an earlier edit, the new author, member or other row shows no fields. | Payload 3.97 itself, in every editor with rows. Found with authors, confirmed with committee members | Only within about a quarter of a second; reproduced with a network delay of 500 ms | Any other edit in the form brings the fields back, and nothing is lost. Check again after a Payload update. |
| **Buttons turn grey after publishing is refused.** “Save Draft” then waits for another edit. | Payload 3.97 itself. Corrected in the ESC Blog (`ArticlePlace` in `src/admin/fields/blog-fields.tsx`), not in the other editors | After every refused publish of an existing entry | The same few lines in the other editors |
| **Large titles can lose a pixel or two at the end of a word**, as in the “g” of “ESC Blog”. | `RevealWords` in `src/components/motion/kinetic-text.tsx`, used for page titles | 1 to 2 pixels at 1440 wide | A little space inside the mask. Touches approved titles, so it needs approval. |

## When the final domain is known

- `metadataBase`, so that canonical addresses and sharing images carry the domain. Until then the sharing image uses the address the server believes it has.
- The structured data of Blog articles (`src/app/(site)/blog/[slug]/page.tsx`) leaves out the article's address and image on purpose. Add both.
- A sitemap. It should include every published `/blog/[slug]`.

Layout shifts of 0.1 or less count as good (Core Web Vitals).
