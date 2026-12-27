/*
 * npm run content:starting-draft -- about            shows the text, without contacting the database
 * npm run content:starting-draft -- about save       saves it as a private draft
 * The same for fairwork-pledge.
 *
 * Fills an empty editor with the text of the old website, as a draft to check
 * and correct. It never publishes, and it refuses to touch a page on which any
 * work has been saved. Names of office holders, old numbers and contact
 * details are left out on purpose: the list it prints says what to check.
 */
import { getPayload } from "payload";
import config from "../src/payload.config";
import drafts from "./starting-drafts.json";

// Payload passes on plain words only, not options such as --save.
const [name, action, ...rest] = process.argv.slice(2);
const isPage = (value: string | undefined): value is keyof typeof drafts => Boolean(value && Object.hasOwn(drafts, value));
if (!isPage(name) || (action && action !== "save") || rest.length) {
  console.log(`Say which page, and add the word save to save it: ${Object.keys(drafts).map((page) => `${page} [save]`).join(" or ")}`);
  process.exit(1);
}

const { check, data } = drafts[name];
if (action === "save") await save(name);
else console.log(`${JSON.stringify(data, null, 2)}\n\nNothing was saved, and the database was not contacted. Add the word save to save this as a private draft.\n`);
console.log(`To check before publishing:\n${check.map((item) => `  - ${item}`).join("\n")}\n`);
process.exit(0);

async function save(slug: keyof typeof drafts) {
  const { host, pathname } = new URL(process.env.DATABASE_URI ?? "");
  console.log(`\nPage: ${slug}\nDatabase: ${pathname.slice(1) || "(default)"} on ${host}\n`);
  // Connecting already prepares the collections and indexes, as every start of the website does.
  const payload = await getPayload({ config });
  // The first time a page is used, the database may still be preparing its
  // place and ask to try again. Nothing was saved when it does.
  for (let attempt = 1; ; attempt++) {
    const current = await payload.findGlobal({ slug, depth: 0, draft: true });
    const { totalDocs: versions } = await payload.countGlobalVersions({ global: slug });
    if (current.updatedAt || versions) {
      console.log("Something has already been saved on this page, so nothing was changed.");
      process.exit(1);
    }
    try {
      await payload.updateGlobal({ slug, data: { ...drafts[slug].data, _status: "draft" } as never, draft: true });
      break;
    } catch (error) {
      const temporary = (error as { hasErrorLabel?: (label: string) => boolean }).hasErrorLabel?.("TransientTransactionError");
      if (!temporary || attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  console.log("Saved as a private draft. Nothing is on the website.\n");
}
