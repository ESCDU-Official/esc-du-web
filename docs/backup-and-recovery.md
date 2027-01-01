# Backup and recovery

The free plans of Atlas and Supabase make no backups. If nobody makes one, nobody has one.

## What has to be kept

| What | Where it lives | In the backup |
|---|---|---|
| All content, drafts, old versions, the administrator | MongoDB Atlas | Yes |
| Photographs, as they were uploaded | Cloudinary | Yes |
| PDFs | Supabase | Yes |
| Code | GitHub | No. Every copy of the repository is one |
| Transcripts of the old website, and the test tools | The folders `weebly-source-material` and `testing-workspace` beside the project, on one computer | **No.** Copy them by hand. What of the second is worth keeping is in its README |
| Settings and passwords | Vercel, `.env.local` | **No.** Keep them in a password manager that two people can open |
| Who owns the domain and the accounts | The services | No. Write it down for your successors |

Resized photographs are made again when needed.

## Make a backup

Once a month, before every update of Payload, before a large import, and before deleting much. From the project folder, on a computer whose `.env.local` leads to the database **and** the storage that you want to save:

```bash
npm run backup -- make DATABASE_NAME "D:/Backups/escdu-2027-01"
npm run backup -- check "D:/Backups/escdu-2027-01"
```

- It only reads. `DATABASE_NAME` has to be typed so that you know which database you are saving.
- The database is read as it was at one moment, also while somebody is editing. If it cannot do that, it says so: then repeat it when nobody works in the admin.
- It names every file that the database knows but storage does not have. Look into those.
- Downloading counts against the monthly amounts of Supabase (5 GB) and Cloudinary.

**A backup is as secret as the admin.** It holds drafts, private files, private notes and the protected form of the password. Keep two copies in different places, one of them not on a computer that is used every day. Never put it into the repository or a shared folder. Keep the last three.

## Bring it back

In this order:

1. **Find out what is lost**, and stop editing. One damaged entry does not need a backup: use **Versions** in the admin, or the trash.
2. **Check the backup:** `npm run backup -- check FOLDER`.
3. **Create a new, empty database** in Atlas, with a new name. Never restore over the damaged one: you may still need it, and the tool refuses.
4. **Enter its address** as `DATABASE_URI` in `.env.local`. If storage was lost as well, also the settings of the new folder and bucket.
5. **Restore.** Add `files` only if photographs or PDFs are missing. It puts back what is missing, and never replaces or deletes a stored file:

   ```bash
   npm run backup -- restore FOLDER NEW_DATABASE_NAME
   npm run backup -- restore FOLDER NEW_DATABASE_NAME files
   ```

6. **Check it:**
   - `npm run storage:check`: no record without a file.
   - `npm run dev`: sign in, and look at the dashboard, a page of each section, an old version and a PDF.
7. **Switch the website over:** change `DATABASE_URI` in Vercel, and deploy again. The deployment builds all pages from the restored content.
8. If the password is not known any more: `npm run admin:password -- NEW_DATABASE_NAME`.
9. **If somebody had access who should not have**, first change the passwords of Atlas, Cloudinary and Supabase, and `PAYLOAD_SECRET`.

Everything that was entered after the backup is lost. Files that were uploaded after it stay in storage, and `storage:check` lists them as “stored without a record”.

If a restore stops halfway, delete that new database and start again with an empty one.

## Practise it

Once a year, restore the latest backup into a new database, without `files`, and look at it with `npm run dev`. Delete that database afterwards. A backup that was never restored is only a hope.

The tool was tested with a local database and test storage: every record, version and index came back the same, and a deleted photograph and a deleted PDF were put back. It has **not** been used with Atlas yet, so make the first real backup before the launch, not after a loss.
