/*
 * npm run deploy:check
 *
 * Says which settings of a production server are missing in this environment.
 * It names them, never shows a value, and contacts nothing.
 */
import { missingSettings } from "../src/cms/environment";

const missing = missingSettings({ ...process.env, NODE_ENV: "production", VERCEL_ENV: "production" });
console.log(missing.length ? `Before this can be a production server:\n${missing.map((note) => `  - ${note}`).join("\n")}` : "Every setting of a production server is present. Whether the values are right shows only when they are used.");
process.exit(missing.length ? 1 : 0);
