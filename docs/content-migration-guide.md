# Bringing in the old content

What is known about the old ESCDU website, what is missing, and how to enter it. **No historical content has been entered yet.** This guide names no private contact details, and none may be added.

How the admin works: [admin-guide.md](admin-guide.md). Open questions in detail: [phase-6-summit-questions.md](../phase-6-summit-questions.md) and [phase-6-resources-questions.md](../phase-6-resources-questions.md).

## Where the material is

| Material | Place |
|---|---|
| Transcripts of the old Weebly website, 33 files. Start with `checklist.md` and `blogs/inventory.md` | Folder `weebly-source-material` beside the project on the developer's computer. **It is in no repository and no backup: copy it to a safe place** |
| Nine original PDFs: BSDED 1–6, Ceteris Paribus 5–7 | Public [Google Drive folder](https://drive.google.com/drive/folders/10WVKW50ccbIRxFR6uY1qc9D9GcMS8Aux) of the Center |
| Videos of the Digest (January 2021 to March 2022), and of the 2nd to 5th Summits | The Center's YouTube channel `UCZB1rG1bcA7PcvPcWkQ4K5Q` |
| Healthcare report of 2020, 60 pages | Linked from the [ESC Research Portal](https://escdu.github.io/escrp/) |
| Everything else | ESC's own files, former committees, the Facebook page |

Rules about the old website:

- **Never link to escdu.org.** The domain belongs to somebody else and leads to gambling. Old posters, PDFs and video descriptions still name it. Fields for links refuse it, and About and Fairwork also in their texts. In all other texts, and inside PDFs and pictures, you have to watch for it.
- Do not publish, change or export the old Weebly website.
- Weebly cut most texts at “Read More”. A text that breaks off is not complete, even if it reads well.

## What was recovered

| Content | Found | Complete | Missing or uncertain | Now |
|---|---|---|---|---|
| About | 1 page | Text yes | Is the founding history correct? Are patron and moderator still in office? Portraits | Draft, after confirmation |
| Fairwork Pledge | 1 page | Yes | Does the Center still take part? Since when? | Draft. The page speaks of a past pledge until this is confirmed |
| Contact | 1 page | – | The three office bearers and their private addresses are out of date: do not use them. Three different Facebook addresses | New details are needed |
| Executive Committee 2025–26 | 16 members | Names, positions | Portraits, spelling, is it still in office? | Publish first, once confirmed |
| Hall of Fame | 10 committees, 2013–14 to 2023–24 | Names, positions | **2024–25 is missing entirely.** One committee served 2020–22. Spelling differs between years. Portraits | After the current committee |
| Publications | Ceteris Paribus 5, 6, 7; BSDED 1 to 6 | Covers and PDFs exist | Ceteris Paribus 1–4. Ceteris Paribus 8 and BSDED 7 were only announced. Ceteris Paribus 6 and 7: the exact date | Publish as the first archive |
| ESC Blog | 53 articles, May 2020 to July 2026 | **1** | 52 break off at “Read More”. The articles from August 2016 to April 2020 (26 months of the archive) were never seen | The 52 stay drafts |
| Monthly Digest | 22 posts | 8 (August 2021 to March 2022) | 14 break off. Two world editions of early 2019 do not say which month they are about | 8 can follow after review |
| News and Events | 10 posts | 8 | Older posts were not reachable | As past **Events** if the date is certain |
| Summits | 2018, 2019, 2020, 2022, 2024, 2025, 2026 | None | One table for each in the [question list](../phase-6-summit-questions.md). The 4th (2022) is almost complete | Drafts. None can be published without confirmation |
| Book Archive | 20 books, 4 in each of the 5 disciplines | Title, author | All 20 synopses break off. Prices are of 2021: **do not enter them** | Drafts, or write new synopses |
| Digital Library | 2 files named | – | Both PDFs are lost: the summit booklet of 2018 and “অর্থমনর্থম ০১” | Wait |
| Research | The healthcare report | Link works | Who holds the rights? See the [question list](../phase-6-resources-questions.md) | At most a link, never the file |
| Announcements | Calls for BSDED 6 and Ceteris Paribus 7 | Yes | Both are over | Leave out, or as old notices |
| Photographs | 26 images of the old homepage described, none saved | – | Originals, names of photographers, permission | Ask ESC for originals |

In all: 124 posts found, 27 of them complete.

**Sources that contradict each other** are listed for the Summits in the question list. Besides those: the office bearers on the old Contact page are not those of 2025–26, and the names of some people are spelled in several ways. Ask the person. Never decide by what is more likely.

## Before anything is entered

The client (the Center) has to confirm:

1. Official email, office address, phone if there is one, and the right social media addresses.
2. Which committee is in office, its session, and the spelling of every name.
3. Members of 2024–25.
4. Permission for photographs, portraits, posters and logos of partners.
5. That the publications may be offered as PDFs, and that the authors agreed to it.
6. The history on the About page, patron and moderator.
7. Whether the Fairwork pledge still holds.
8. The open questions about Summits and Resources.

And technically: a [backup](backup-and-recovery.md), and the right database. Look at the address in the browser: entries made at the real website go into the real database.

## Order of work

Each step makes the next one easier. Publish step by step; nothing has to wait for the whole.

1. **Site Settings**: contact and social media. The foot of every page depends on them.
2. **Current committee**: enter it, publish it, press **Make this the current committee**.
3. **Homepage**: part by part. See below.
4. **About ESCDU** and **Fairwork Pledge**. `npm run content:starting-draft -- about` shows the old text with a list of facts to check. With the word `save` at the end it is stored as a private draft in the database of `.env.local`. It publishes nothing and overwrites nothing.
5. **Publications**: nine volumes, then the texts in **Publication Series**, then the switch for the homepage.
6. **Hall of Fame**: the ten committees, the latest first.
7. **Events** with a certain date; then **Homepage Events**.
8. **Monthly Digest**: the eight complete editions.
9. **Photo Albums**, as soon as there are originals and permissions. Link an album to its event.
10. **Summits**, in the order 2022, 2024, 2020, 2018, 2019, 2026, 2025.
11. **ESC Blog**: the complete article, then each one whose whole text is found.
12. **Books** and **Resources**.

Enter about ten entries, check them as described below, and only then go on. Make a backup after each large step.

## What stays a draft

- Every article, Digest edition or synopsis that breaks off. Tick **Incomplete article**, **Incomplete edition** or **Incomplete entry**: then it cannot be published by mistake.
- Anything with a question that nobody has answered. Write the question and the source under its private notes, or in your table where an entry has none.
- Facts known from the press only, until ESC confirms them.
- PDFs and photographs without permission: do not even upload them.

An old volume of a publication may be published with gaps: tick **Older issue with incomplete records**. An old committee may be published without portraits.

## Preparing files

- **Photographs:** the original from the camera or the person, not a copy from Facebook or a screenshot. Turn and cut it, 2000 pixels on the longer side, JPG, under 2 MB, never above 10 MB. Write down who took it and who allowed it.
- **Portraits:** at least 800 pixels wide, with some space around the head. The framing is set in the committee entry.
- **PDFs:** the final version, under 50 MB. Look at every page for private phone numbers, signatures and comments. Look in the file's properties for private names.
- **Covers:** the first page of the PDF as an image, upright, at least 1000 pixels high.
- **Names of files:** `bsded-volume-6-cover.jpg`, not `IMG_2034.jpg`.
- **Free storage is small:** 1 GB for all PDFs together. Add up the sizes first.

## Replacing the samples on the homepage

Until they are replaced, the homepage shows invented texts, sample people and photographs from Unsplash. **The website must not go public with them.**

1. In **Homepage**, fill in one tab after another, tick **Use this content on the website**, and publish. Real photographs are needed for Activities and Gallery.
2. The committee comes from the current committee, events from **Homepage Events**, volumes from the switch in **Publication Series**.
3. Open the homepage signed out. The words “placeholder” and “sample” must not appear anywhere, and no picture may come from `images.unsplash.com`.
4. Then a developer removes the samples from the code: the note at the top of `src/content/sample-homepage.ts` says how, and `images.unsplash.com` goes out of `next.config.ts`.

## Checking what was entered

For each batch, signed out and in a private window:

- [ ] The entry is in its list, at the right place, and its own page opens.
- [ ] Text compared with the source from beginning to end, also Bangla letters.
- [ ] Date, volume, month and session are right.
- [ ] Every photograph appears, with an alt text. Every PDF opens and is the right one.
- [ ] No link leads to escdu.org, escdu.com or a private Google Drive file.
- [ ] It looks right on a phone.

Then, in the admin: the number of entries matches your list, and everything incomplete says **Draft**. Technically: `npm run storage:check` finds no record without a file. Then make a backup.

Keep a simple table of every old item: entered, draft, left out, and why. Your successors will ask.
