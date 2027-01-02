# Putting the website online, and keeping it there

For whoever looks after the ESCDU website. Facts about Vercel, Atlas, Supabase and Cloudinary were read in their documentation on 1 January 2027. Plans and limits change, so look again before deciding.

Nothing has been deployed yet. What is marked **check after deploying** could only be reasoned about or imitated so far.

The order of everything before the launch is in the [launch checklist](launch-checklist.md).

## 1. Decide first

**Accounts.** The website needs GitHub, Vercel, MongoDB Atlas, Cloudinary, Supabase and a registrar for the domain. Register them with an address of the Center, not of a person, and write down who has access. YouTube and Google Drive hold what the website only links to.

**The repository blocks the free plan.** Vercel's free plan (Hobby) cannot deploy from a *private* repository that belongs to a GitHub *organisation*. It is also meant for “personal, non-commercial use”, and Vercel's documentation does not say whether a student organisation counts. Ask Vercel before launch.

| Way | Cost | Remember |
|---|---|---|
| Vercel Pro, repository stays as it is | $20 a month for each developer | The only way without moving anything |
| Private repository in the personal account of the person who owns the Hobby account | None | Commits must come from that person. The organisation no longer owns the working copy |
| Public repository | None | Everybody can read the code and its history. Look through the history for secrets first |

Other free plans the website depends on:

| Service | Limits that matter | What to do |
|---|---|---|
| Vercel Hobby | 100 GB transfer, 1 million requests, 4 hours of computing and **5,000 resized images** a month; above that the website is paused or new images fail. Logs are kept for one hour | See “Resized images” below |
| MongoDB Atlas M0 | 0.5 GB, 500 connections, **no backups**, paused after 30 days without a connection | Back up by hand: [backup-and-recovery.md](backup-and-recovery.md) |
| Supabase Free | 1 GB in total, 50 MB for a file, 5 GB of downloads a month, **paused after a week without activity**, no backups | Run `npm run storage:check` every week, and open one PDF on the website |
| Cloudinary Free | 10 MB for an image, 25 credits a month | Look at the usage page once a month |

**Resized images.** The website keeps a resized image for one day, so a photograph that is looked at every day is resized again every day, and each time counts. 5,000 a month are about 160 a day. A busy gallery can need more. Do not solve that by keeping them for 31 days: copies of a photograph that was taken offline would stay longer. Watch the number in Vercel's usage page instead.

**Photographs that are taken offline.** When a photograph is withdrawn, replaced or deleted, the website asks Vercel to remove its resized copies, at once and again ten seconds later. This needs no setting. A device that has already shown the photograph can keep its own copy for up to a day; no website can take that back. Vercel's documentation says that it may keep resized images for up to 31 days, so check once that the removal works: section 5.

## 2. Settings

Enter them in Vercel under **Settings > Environment Variables**, never in a file of the repository. `npm run deploy:check` says which ones are missing in the environment where it runs. It never shows a value.

| Name | What it is |
|---|---|
| `SITE_URL` | The public address alone: `https://www.example.org`. Used for canonical links, sharing images, the sitemap and for deciding who may use the admin. **Until it is set, search engines are told not to list the website** |
| `DATABASE_URI` | The Atlas connection string, with the name of the database before the `?` |
| `PAYLOAD_SECRET` | At least 32 random characters. Signs the sign-ins. Changing it signs everybody out |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | Images. Use a key that may only manage this one folder, not the root key |
| `DOCUMENTS_S3_ENDPOINT`, `DOCUMENTS_S3_REGION`, `DOCUMENTS_S3_BUCKET`, `DOCUMENTS_S3_ACCESS_KEY_ID`, `DOCUMENTS_S3_SECRET_ACCESS_KEY` | PDFs. The bucket must be private |

Never put `NEXT_PUBLIC_` in front of a name: that sends the value to every visitor. A change takes effect with the next deployment. `SITE_URL` must be there while the website is *built*, too.

`VERCEL`, `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_BRANCH_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_DEPLOYMENT_ID` and `VERCEL_GIT_COMMIT_SHA` come from Vercel. Leave “Automatically expose System Environment Variables” on.

### Keep the three environments apart

| | Development | Preview | Production |
|---|---|---|---|
| Where | Your computer, `.env.local` | Vercel, for branches | Vercel, for `main` |
| Database | A database of its own | A database of its own | The real one |
| Files | A Cloudinary folder and a bucket for tests | The same test storage, or none | The real folder and bucket |
| `SITE_URL` | Leave out | Leave out | The real address |
| Search engines | Kept out | Kept out | Allowed |

Today `.env.local` leads to the real database. Change that at launch. Something published from your computer would be saved in the real database, but the website would not learn of it, and could show the old page for up to a day.

Give each database an Atlas user of its own that may only read and write that one database. A build reads the database, so Preview needs a working one. If you do not want previews, turn them off in the project's Git settings.

## 3. First deployment

1. **Back up** the real database and files: [backup-and-recovery.md](backup-and-recovery.md).
2. **Atlas > Network Access:** the free and Pro plans of Vercel have no fixed addresses, so all addresses (`0.0.0.0/0`) must be allowed. The password of the database user is then the only protection: make it long and random, and use it nowhere else.
3. **Vercel > Add New Project:** choose the repository. Vercel recognises Next.js; leave the build settings as they are.
4. **Settings > General > Node.js Version:** 24.x, as in `package.json`. Payload 3.97 needs at least 24.22.3, and Vercel chooses the last two numbers itself. **Check after deploying** that the build log shows at least that.
5. **Settings > Functions > Region:** choose the region nearest to the Atlas database. Publishing needs many short questions to the database, one after the other, and every kilometre counts for each of them. Without a choice it is Washington.
6. Enter the settings for Production, without `SITE_URL` for now.
7. Deploy, and go through the list in section 5 at the `vercel.app` address. Search engines stay out as long as `SITE_URL` is missing.

There must already be an administrator in the database. A production server never creates one, so that no visitor can claim the admin.

## 4. The domain

1. **Settings > Domains:** add it and enter at the domain's registrar what Vercel shows. Add the address with and without `www`, and let one lead to the other.
2. Wait until Vercel says that the certificate is valid.
3. Set `SITE_URL` to the address that visitors end up at, for Production only.
4. Deploy again. Nothing in the code changes.
5. Check `/robots.txt` and `/sitemap.xml`, then enter the sitemap in Google Search Console.

The old domain escdu.org is lost to somebody else. Never use it or link to it.

## 5. Check after every larger deployment

- The homepage, one page of each section and the menu on a phone.
- `/health` says `{"ok":true}`.
- Sign in at `/admin`, and sign out.
- Save a draft, look at its preview, publish it, look at the page, unpublish it. The page must change at once.
- **After the first deployment:** upload an image of nearly 10 MB and a PDF of nearly 50 MB, publish both, and open them signed out. Publish an album of 40 photographs and look at the time in the function's log: it must stay well below 60 seconds.
- **After the first deployment, once:** publish an album with a test photograph and open it signed out. Copy the address of the picture (it begins with `/_next/image`). Unpublish the album, wait fifteen seconds, and open that address in a private window: it must show a small plain pale square, not the photograph. If the photograph is still there, do not publish photographs that may have to be withdrawn until this is solved.
- A wrong address shows “There is no page at this address”.
- At the real domain, the page source has a `canonical` link with the real address and no `noindex`. At a preview address there is a `noindex`.
- `x-vercel-cache` in the browser's network tab says `HIT` on the second visit of a page.
- The log has no line with `"event":"settings"`.

## 6. Protection in front of the website

- **Sign-in attempts.** Payload locks an account for ten minutes after five wrong passwords. In addition, set one rule in **Firewall > Rate Limiting**: path `/api/users/login`, 10 requests in 60 seconds for each address. The free plan allows one such rule.
- **Large requests.** Vercel refuses anything above 4.5 MB before it reaches the website. Uploads are not affected, because the browser sends files straight to Cloudinary and Supabase. The website itself refuses more than 100 KB from anyone who is not signed in when it is sent to `/api`. A form sent to an ordinary page is read up to 4 MB before it is refused; only Vercel's firewall can limit how often.
- **Previews.** Leave “Vercel Authentication” on, so that only your team can open them.
- Turn on two-step sign-in for GitHub, Vercel, Atlas, Cloudinary, Supabase and the domain's registrar. Whoever owns one of these accounts owns the website. Two people of the Center should have access to each.

## 7. A forgotten password

The website cannot send emails, and its “Forgotten password” page says so. On a computer whose `.env.local` leads to the right database:

```bash
npm run admin:password -- DATABASE_NAME
```

It asks for the new password twice, without showing it, opens a locked account and signs out every browser. `DATABASE_NAME` is the name in `DATABASE_URI`. To recover by email instead, the website needs an email service and one more package (`@payloadcms/email-nodemailer` or `@payloadcms/email-resend`). Then remove the notices in `src/collections/users.ts`, `src/admin/texts.ts` and `src/app/(payload)/admin-interface.css`.

## 8. When something is wrong

A visitor who meets an error sees a short page with a number. **Vercel > Logs**, search for that number:

```json
{"level":"error","event":"request","digest":"358159042","name":"…","route":"/blog/[slug]", …}
```

| `event` | Meaning |
|---|---|
| `settings` | A setting is missing. Only names are given |
| `request` | A page, an action or the API failed. `route` says where |
| `health` | A monitoring service asked, and the database did not answer |

Addresses, email addresses, keys and what visitors typed are removed from these lines. Payload writes lines of its own, which can name the database server, but not its password. The log is private: do not paste it in public.

| Seen | Look at |
|---|---|
| “This website cannot be shown right now” | Is the Atlas database paused? Does Network Access still allow all addresses? |
| Pages that were opened before still work, others do not | The same: ready pages need no database |
| Images or PDFs are missing | Is the Supabase project paused? Is the monthly amount of Cloudinary used up? |
| New images do not appear, answer 402 | The resized images of the month are used up |
| A deployment fails with “Failed to fetch … from Google Fonts” | Google was not reachable while building. Deploy again; the website itself stays as it was |

**Monitoring.** Let a free uptime service open `/health` every five minutes and write to two people. That also keeps the Atlas database from being paused. It does *not* ask Supabase or Cloudinary. Vercel keeps logs for only an hour on the free plan and a day on Pro; a service that collects errors, such as Sentry, would keep them longer, but needs an account and a package. Not needed for the launch.

## 9. Going back

**Vercel > Deployments > … > Instant Rollback** brings back the version before (on Pro, any earlier one). It takes seconds.

- Only the code goes back. Content, files and settings stay as they are. Content is corrected with **Versions** in the admin.
- Afterwards Vercel no longer puts new versions online by itself: promote the next good one by hand.
- Then undo the change in Git (`git revert`), so that the next deployment does not bring it back.

## 10. Working on the website after launch

1. Make a branch, and change and test it with the development database.
2. `npm run lint` and `npm run build`.
3. Push the branch, and look at its preview.
4. Merge into `main`. Vercel puts it online.

- Before updating Payload, read “Before updating Payload” in the [README](../README.md).
- A new field that is optional needs nothing else. Before removing or renaming a field, back up, and remember that a rollback brings back code that still expects the old one.
- Once a month: a backup, the usage pages of all four services, and `npm run storage:check`.
