# Phase 5G technical backlog

Known issues and their state after Checkpoint E (1 January 2027). What stays open is named in every test report until it is solved. Layout shifts of 0.1 or less count as good (Core Web Vitals).

## Still open

| Issue | Where it comes from | Measured | What could be done |
|---|---|---|---|
| **A withdrawn photograph can still be seen on a device that has shown it.** For up to one day, and only by whoever opens the same page or picture address there again. | A browser keeps a picture for the day it was told to. Nobody can take it back. | Copies kept by the server are removed: see “Solved” | Nothing for copies already on a device |
| **Without Vercel, a copy kept by the server stays for up to one day.** The first request after that day can still receive it once. | Next.js has no way to remove one resized picture. On Vercel the website asks for its removal when a photograph is withdrawn. | Tested with an imitation of Vercel. **The real removal can only be tested after the first deployment** | Section 5 of the [deployment guide](docs/deployment-guide.md) has the check |
| **A page can stay old for a moment after publishing.** Only if someone reloads it without pause at that very moment. | Next.js's page cache | 45 of 2,800 publications under constant requests, for about 60 to 80 milliseconds, then correct by itself | None needed unless it is ever seen to last |
| **Typing is slower in the very largest Summit.** With 120 people and 100 sessions, each key in a session takes a noticeable moment. No letter is lost. | Payload 3.97: the heading of each row reads the whole form after every key | At every maximum at once about 0.22 s per key; with 60 people and 40 sessions 0.06 s; with a real programme 0.02 s | None without replacing Payload's lists of rows |
| **A form posted to an ordinary page is read up to 4 MB, then refused.** | Next.js has one limit for the whole website, and the admin needs 4 MB | 200 requests of 3.8 MB, 20 at a time: 2.2 s | Vercel's firewall, section 6 of the deployment guide |
| **Some controls of the admin have no name for screen readers, and the sorting arrows of lists are small.** | Payload 3.97 itself: icon buttons, choice fields, the tab list, the text editor's toolbar | `d2-admaxe` in the testing workspace. No contrast finding is left | An update of Payload |
| **A refused restore names several possible reasons, not the one that applies.** Nothing is changed by the refusal. | Payload's Restore button shows one fixed text; ours is in `src/payload.config.ts` | `rs-ui` in the testing workspace | An update of Payload, or a button of our own |
| **The large photograph in the viewer is reported by the automatic accessibility check.** The strip of photographs can be scrolled but holds nothing that Tab stops at. | Our photo viewer. The arrow keys, Home, End and the buttons move it, so nobody is stuck | `a-axe` in the testing workspace, 1 finding at both widths | Look at it again with a screen reader, as the launch checklist asks |
| **Very rarely, a new photograph is refused with “File type text/plain (from extension jpg) is not allowed”.** Nothing is saved. Saving again works. | Cloudinary has accepted the file but answers “not found” for a moment. Payload takes the empty answer for a text file | Once in the regression of Checkpoint E, passed when repeated. In a separate measurement 0 of 96 new images | In `staticHandler` of `src/cms/cloudinary.ts`, ask a few times more when a *new upload* is not found |

Safari skips links when Tab is pressed, on every website, until “Press Tab to highlight each item on a webpage” is turned on in its settings. That is not a defect of this website.

## Solved in Checkpoint D2

| Issue | Before | After |
|---|---|---|
| Resized copies of withdrawn photographs were renewed for ever | Still sent after 7 days, and after permanent deletion | Removed when the change is saved (on Vercel); elsewhere gone after a day. A photograph published again gets a new address (`src/cms/photo-copies.ts`) |
| Visitors could send the login a request of any size | 25 MB read | Refused above 100 KB, unread (`src/cms/request-size.ts`) |
| Save and Publish turned grey after a refusal; the reason was missing | Corrected only in some editors | Every editor (`src/admin/open-form.tsx`, `src/cms/refusal.ts`) |
| The committee photograph moved the page | 0.158 at 1440 wide, 0.219 at 1024 | 0.004 and 0.007 |
| The footer moved when its font arrived | 0.367 at 1440 wide, 0.524 at 1024 | 0.009 and 0.014 |
| Small labels, the phone menu and the events' badge were faint | 2.95 to 4.2:1 | At least 4.5:1 |
| The arrows of the main menu were narrow | 16 by 36 px | 24 by 36 px, looks the same |
| Ends of letters in large titles were cut | 1 to 2 px, more in italics | Whole |
| Text was cut or left the window with letters of 200% | Play button, homepage titles, event filter | None on 37 pages |
| Lists on the homepage held things that are not list items | 4 lists | None |
| The admin asked gravatar.com for a picture | A code made from the email address was sent | A plain symbol; nobody is asked |
| Menu links of the admin without a symbol | 4 | None |
| Tabs of large editors left the screen of a phone | 1133 px of tabs on 390 | On several lines |
| “<No Language>” in the list of Resources | | “—” |

## Solved in Checkpoint E

| Issue | Before | After |
|---|---|---|
| The list on /research left the window of a phone with letters of 200% when an entry names a long website | 41 px too wide at 390 in Firefox | Fits (`src/components/resources/resource-list.tsx`) |

## Decide before the launch

- **Resized images.** Vercel's free plan resizes 5,000 images a month. With the cache of one day, a busy gallery can need more. See “Resized images” in the [deployment guide](docs/deployment-guide.md). The website's own photographs can only be resized at addresses that its pages have used. While sample pictures from Unsplash are still on the homepage, strangers could use the website to resize other pictures from there: remove `images.unsplash.com` from `next.config.ts` with the last sample picture.
