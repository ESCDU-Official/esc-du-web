/*
 * npm run storage:check
 *
 * Lists files that no record uses, for example after a browser was closed in
 * the middle of an upload, and records whose file is missing. It only reads.
 */
import { getPayload } from "payload";
import config from "../src/payload.config";
import { checkStorage } from "../src/cms/storage-check";
import { cloudStorage } from "../src/cms/uploads";

if (!cloudStorage) {
  console.log("Permanent storage is not set up here, so there is nothing to check.");
  process.exit(0);
}
const report = await checkStorage(await getPayload({ config }));
for (const [collection, { missing, unused }] of Object.entries(report)) {
  console.log(`\n${collection}: ${unused.length} stored without a record, ${missing.length} records without a file`);
  for (const key of unused) console.log(`  no record: ${key}`);
  for (const key of missing) console.log(`  no file:   ${key}`);
}
process.exit(0);
