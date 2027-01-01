# Launch checklist

State of 1 January 2027, after Checkpoint E. Nothing has been deployed. Whatever depends on Vercel, Atlas or a real domain was reasoned about or imitated on one computer, never seen in reality.

## Before any visitor sees the website

These are not optional. The website must stay unpublished, or protected by a password, until all are done.

1. **A way to host it is chosen.** Vercel's free plan cannot deploy this private repository of an organisation: [deployment guide](deployment-guide.md), section 1.
2. **Development has a database of its own.** Today `.env.local` leads to the real one, so a mistake on a computer changes real content.
3. **The first backup of the real database is made, and restored once** into an empty one. The tool has never run against Atlas.
4. **No samples on the homepage.** Invented people, events and texts, and Unsplash pictures, are shown until each part is filled in: [migration guide](content-migration-guide.md).
5. **Real contact details** in Site Settings, and the current committee.
6. **The removal of withdrawn photographs works on Vercel.** It has only been imitated: deployment guide, section 5.
7. **Sign-in attempts are limited** in Vercel's firewall: deployment guide, section 6.
8. **The administrator has a strong password** that is used nowhere else, kept where two people can reach it.

## Completed in code

- [x] All public pages, in Bangla and English, for phones, tablets and computers
- [x] Admin for every kind of content: drafts, preview, publishing, withdrawal, versions, trash
- [x] One administrator; nobody can register, and a production server never creates an account
- [x] Private files stay private; photographs and PDFs follow the content that uses them
- [x] Sitemap, robots, canonical addresses, sharing data, error pages, security headers
- [x] Search engines are kept out until `SITE_URL` is set
- [x] Tools for backup, recovery, forgotten password, storage and settings
- [x] Regression tests outside the repository: [project handover](project-handover.md), “Testing”

## Requires information from the client

- [ ] Official email, address, phone, social media
- [ ] Current committee with portraits; the session 2024–25
- [ ] Texts and photographs for the homepage, About and Fairwork
- [ ] Rights to photographs, publications and the healthcare report
- [ ] The open questions about [Summits](../phase-6-summit-questions.md) and [Resources](../phase-6-resources-questions.md)
- [ ] The official logo as a file, if the one in use is not final
- [ ] The new domain
- [ ] Who looks after the website after launch: two people

## Requires account configuration

- [ ] Every account (GitHub, Vercel, Atlas, Cloudinary, Supabase, domain) belongs to an address of the Center, not of a person
- [ ] Two-step sign-in, and two people with access, for each
- [ ] Atlas: a database and a user for production, another for development, each user for one database only
- [ ] Cloudinary and Supabase: keys that may only manage the production folder and bucket; the bucket is private
- [ ] Settings and passwords in a password manager

## Requires hosting configuration

- [ ] Vercel: plan, project, Node.js 24.x, region near Atlas, settings for Production only
- [ ] Atlas: network access for Vercel
- [ ] Firewall: one rate limit for `/api/users/login`
- [ ] Domain with and without `www`, then `SITE_URL`, then a new deployment
- [ ] Uptime service on `/health`

## Requires a real deployment

Checks that cannot be made before: deployment guide, section 5.

- [ ] Build on Vercel, with Node.js 24.22.3 or later in its log
- [ ] Sign-in, draft, preview, publish, unpublish
- [ ] Upload of an image near 10 MB and a PDF near 50 MB
- [ ] An album of 40 photographs is published in well under 60 seconds
- [ ] A withdrawn photograph disappears
- [ ] `x-vercel-cache: HIT` on the second visit
- [ ] Instant Rollback was tried once

## Requires a look by people

- [ ] An iPhone with Safari and an Android phone with Chrome. Tests used the browsers' engines on Windows, not real phones
- [ ] A screen reader, for the homepage, an event and a Summit. Automated checks find only a part of all obstacles; conformity with WCAG is not claimed
- [ ] A Bangla reader looks at line breaks and letters
- [ ] An editor of ESC enters one item of each kind with the [admin guide](admin-guide.md)
- [ ] Every link and every PDF, once the content is in

## Later

- Email for a forgotten password
- A service that collects errors
- Statistics without cookies
- Redirects from old addresses, if the Center regains a former domain
- Full texts of the old articles, if somebody finds them
- What [phase-5g-backlog.md](../phase-5g-backlog.md) names as still open

## Order of work

1. Push the code. Decide about hosting, plan and owner of the accounts.
2. Create the development database and its storage, and change `.env.local` to them.
3. Back up the real database, restore it into an empty one, look at it.
4. Deploy to Vercel **without** `SITE_URL`. Protect it (Deployment Protection), or tell nobody the address; search engines stay out.
5. Go through “Requires a real deployment”. Stop if withdrawing a photograph does not work.
6. Enter the content in the order of the migration guide. Back up after each large step.
7. Remove the samples from the code, deploy, and check the homepage signed out.
8. Firewall rule, uptime service, second person with access.
9. Look at it on real phones, and let the Center approve it.
10. Connect the domain, set `SITE_URL`, deploy again, check `/robots.txt` and `/sitemap.xml`.
11. Announce it. Look at the log and the usage pages every day of the first week, then monthly.

**If something goes wrong:** Instant Rollback for code, Versions for content, the backup for everything else.
