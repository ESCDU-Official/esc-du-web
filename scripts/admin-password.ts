/*
 * npm run admin:password -- DATABASE_NAME
 *
 * For a forgotten password: sets a new one for the one administrator, in the
 * database of DATABASE_URI. It asks for it twice and never shows it. It also
 * opens a locked account and signs out every browser. It creates nobody.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { getPayload } from "payload";
import config from "../src/payload.config";

const SHORTEST = 12;
const stop = (text: string): never => {
  console.error(text);
  process.exit(1);
};

const [name, ...rest] = process.argv.slice(2);
const database = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?]+)/.exec(process.env.DATABASE_URI ?? "")?.[1];
if (!name || rest.length) stop("Name the database, so that the right one is changed: npm run admin:password -- DATABASE_NAME");
if (name !== database) stop("DATABASE_URI leads to a database with another name. Nothing was changed.");

// What is typed is not printed.
const lines = createInterface({ input: process.stdin, output: new Writable({ write: (_chunk, _encoding, done) => done() }), terminal: process.stdin.isTTY });
const typed = lines[Symbol.asyncIterator]();
const ask = async (question: string) => {
  process.stdout.write(question);
  const { value } = await typed.next();
  process.stdout.write("\n");
  return String(value ?? "");
};
const password = await ask(`New password, at least ${SHORTEST} characters (it stays invisible): `);
if (password.length < SHORTEST) stop("That is too short. Nothing was changed.");
if (password !== (await ask("The same again: "))) stop("The two were not the same. Nothing was changed.");
lines.close();

const payload = await getPayload({ config });
const { docs } = await payload.find({ collection: "users", depth: 0, limit: 2 });
const [user] = docs;
if (docs.length !== 1 || !user) stop(`There must be exactly one administrator, but there are ${docs.length || "none"}. Nothing was changed.`);
await payload.update({ collection: "users", id: user.id, data: { password } });
await payload.unlock({ collection: "users", data: { email: user.email, password }, overrideAccess: true });
console.log("The new password is set, and every browser is signed out.");
process.exit(0);
