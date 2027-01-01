/*
 * npm run backup -- make DATABASE_NAME FOLDER              copies the database and all files into a new folder
 * npm run backup -- check FOLDER                           compares a backup with its own list, without any connection
 * npm run backup -- restore FOLDER DATABASE_NAME           puts the content into an EMPTY database
 * npm run backup -- restore FOLDER DATABASE_NAME files     the same, and puts back files that are missing from storage
 *
 * The database is the one of DATABASE_URI, and its name has to be typed as
 * well. "make" only reads. "restore" refuses a database that holds anything,
 * never replaces a stored file and never deletes one.
 *
 * A backup holds everything, also drafts, private files and the protected form
 * of the administrator's password. Keep it where only the Center can read it.
 * See docs/backup-and-recovery.md.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import type * as Mongoose from "mongoose";
import { originalImage, restoreImage } from "../src/cms/cloudinary";
import { documentsClient } from "../src/cms/documents-storage";
import { cloudStorage, documentsEnv } from "../src/cms/uploads";

// The driver that Payload's adapter brings along, so no package of our own is needed.
const here = createRequire(import.meta.url);
const { mongo } = createRequire(here.resolve("@payloadcms/db-mongodb"))("mongoose") as typeof Mongoose;
const { EJSON } = mongo.BSON;

const FORMAT = 1;
const BATCH = 200;
type Stored = { name: string; bytes: number; sha256: string };
type Manifest = {
  format: number;
  made: string;
  database: string;
  /** All of it shows one moment. Otherwise it was read while the website could change. */
  oneMoment: boolean;
  collections: (Stored & { collection: string; count: number; indexes: Record<string, unknown>[] })[];
  files: (Stored & { service: "documents" | "media"; key: string })[];
  /** Named in the database, but not found in storage. */
  missing: string[];
};

const stop = (text: string): never => {
  console.error(text);
  process.exit(1);
};
const sum = async (file: string): Promise<Omit<Stored, "name">> => {
  const hash = createHash("sha256");
  for await (const part of createReadStream(file)) hash.update(part as Buffer);
  return { bytes: (await stat(file)).size, sha256: hash.digest("hex") };
};
/** A name from the database or from a list becomes a place inside the folder, and nowhere else. */
const inside = (folder: string, name: string) => {
  const place = path.resolve(folder, name);
  if (!place.startsWith(path.resolve(folder) + path.sep)) throw new Error("A file name leads outside the backup folder.");
  return place;
};

async function connect(expected: string) {
  const uri = process.env.DATABASE_URI ?? "";
  const name = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?]+)/.exec(uri)?.[1];
  if (!name) return stop("DATABASE_URI is missing, or names no database.");
  if (name !== expected) return stop("DATABASE_URI leads to a database with another name. Nothing was done.");
  const client = await new mongo.MongoClient(uri, { serverSelectionTimeoutMS: 15_000 }).connect();
  return { client, db: client.db(name) };
}

/** Every file in the list of the backup must be there and unchanged. */
async function check(folder: string): Promise<Manifest> {
  const manifest = JSON.parse(await readFile(inside(folder, "manifest.json"), "utf8")) as Manifest;
  if (manifest.format !== FORMAT) stop("This folder is not a backup that this script can read.");
  const wrong: string[] = [];
  for (const { bytes, name, sha256 } of [...manifest.collections, ...manifest.files]) {
    const file = inside(folder, name);
    const now = existsSync(file) ? await sum(file) : undefined;
    if (now?.bytes !== bytes || now.sha256 !== sha256) wrong.push(name);
  }
  if (wrong.length) stop(`This backup is damaged: ${wrong.length} of its files are missing or changed.\n${wrong.slice(0, 20).join("\n")}`);
  return manifest;
}

async function make(name: string, folder: string) {
  if (existsSync(folder)) stop("That folder exists already. Name a new one for each backup.");
  const outside = path.relative(process.cwd(), path.resolve(folder));
  if (!outside.startsWith("..") && !path.isAbsolute(outside)) stop("Choose a folder outside the project, so that a backup can never be committed.");
  const { client, db } = await connect(name);
  await mkdir(path.join(folder, "database"), { recursive: true });
  const manifest: Manifest = { format: FORMAT, made: new Date().toISOString(), database: name, oneMoment: true, collections: [], files: [], missing: [] };
  const names = (await db.listCollections({ type: "collection" }).toArray()).map((entry) => entry.name).filter((entry) => !entry.startsWith("system.")).sort();

  // One moment for everything, so that no entry refers to another that is not in the backup.
  let session: ReturnType<typeof client.startSession> | undefined = client.startSession({ snapshot: true });
  try {
    if (names[0]) await db.collection(names[0]).findOne({}, { session });
  } catch {
    session = undefined;
    manifest.oneMoment = false;
  }
  const uploads: { service: "documents" | "media"; key: string }[] = [];
  for (const collection of names) {
    const file = `database/${collection}.jsonl`;
    let count = 0;
    const rows = async function* () {
      for await (const doc of db.collection(collection).find({}, { session, sort: { _id: 1 } })) {
        count++;
        if (collection === "media" || collection === "documents") {
          const { _objectKey, filename } = doc as { _objectKey?: string; filename?: string };
          if (filename && _objectKey) uploads.push({ service: collection, key: `${_objectKey}/${filename}` });
          else if (filename) manifest.missing.push(`${collection}: ${filename} (kept only on the computer where it was uploaded)`);
        }
        yield `${EJSON.stringify(doc, { relaxed: false })}\n`;
      }
    };
    await pipeline(Readable.from(rows()), createWriteStream(inside(folder, file), { mode: 0o600 }));
    const indexes = (await db.collection(collection).indexes()).filter((index) => index.name !== "_id_").map(({ v, ...index }) => (void v, index));
    manifest.collections.push({ collection, count, indexes, name: file, ...(await sum(inside(folder, file))) });
  }
  await client.close();

  if (uploads.length && !cloudStorage) stop("The database names stored files, but the storage settings are missing here. The backup is incomplete: delete the folder and try again with them.");
  for (const [at, { key, service }] of uploads.entries()) {
    const file = `files/${service}/${key}`;
    await mkdir(path.dirname(inside(folder, file)), { recursive: true });
    const body = await original(service, key);
    if (!body) {
      manifest.missing.push(`${service}: ${key}`);
      continue;
    }
    await pipeline(body, createWriteStream(inside(folder, file), { mode: 0o600 }));
    manifest.files.push({ service, key, name: file, ...(await sum(inside(folder, file))) });
    if (at % 25 === 24) console.log(`  ${at + 1} of ${uploads.length} files`);
  }
  // Last, so that a backup that was interrupted has no list and is never taken for a whole one.
  await writeFile(inside(folder, "manifest.json"), JSON.stringify(manifest, null, 2), { mode: 0o600 });
  const total = manifest.collections.reduce((all, { count }) => all + count, 0);
  console.log(`Saved ${total} records of ${manifest.collections.length} collections and ${manifest.files.length} files.`);
  if (!manifest.oneMoment) console.log("The database could not show one moment. Repeat this at a time when nobody edits.");
  if (manifest.missing.length) console.log(`Not in storage, so not in the backup:\n${manifest.missing.map((entry) => `  ${entry}`).join("\n")}`);
}

/** Nothing only when the service says that there is no such file. Every other refusal ends the backup. */
async function original(service: "documents" | "media", key: string): Promise<Readable | undefined> {
  if (service === "documents") {
    try {
      return (await documentsClient().send(new GetObjectCommand({ Bucket: documentsEnv.bucket, Key: key }))).Body as Readable;
    } catch (error) {
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404) return undefined;
      throw new Error("Supabase did not hand over a PDF.");
    }
  }
  const answer = await fetch(originalImage(key));
  if (answer.status === 404) return undefined;
  if (!answer.ok || !answer.body) throw new Error(`Cloudinary answered ${answer.status} for an image.`);
  return Readable.fromWeb(answer.body as Parameters<typeof Readable.fromWeb>[0]);
}

async function restore(folder: string, name: string, withFiles: boolean) {
  const manifest = await check(folder);
  if (withFiles && !cloudStorage) stop("The storage settings are missing here. Nothing was done.");
  const { client, db } = await connect(name);
  for (const { name: collection } of await db.listCollections({ type: "collection" }).toArray()) {
    if (await db.collection(collection).findOne({})) stop("This database is not empty. Restore into a new one. Nothing was changed.");
  }
  // Files first: content that is public should never name a file that is not there yet.
  const result = { kept: 0, restored: 0 };
  if (withFiles) {
    for (const { key, name: file, service } of manifest.files) {
      result[service === "media" ? await restoreImage(key, inside(folder, file)) : await restorePdf(key, inside(folder, file))]++;
    }
  }
  for (const { collection, count, indexes, name: file } of manifest.collections) {
    const target = db.collection(collection);
    let batch: Mongoose.mongo.OptionalId<Mongoose.mongo.BSON.Document>[] = [];
    const send = async () => {
      if (batch.length) await target.insertMany(batch);
      batch = [];
    };
    for await (const line of createInterface({ input: createReadStream(inside(folder, file)), crlfDelay: Infinity })) {
      if (line && batch.push(EJSON.parse(line, { relaxed: false })) >= BATCH) await send();
    }
    await send();
    for (const { key, ...options } of indexes) await target.createIndex(key as Mongoose.mongo.IndexSpecification, options);
    if ((await target.countDocuments()) !== count) stop(`"${collection}" is incomplete. Do not use this database: delete it and try again.`);
  }
  await client.close();
  console.log(`Restored ${manifest.collections.length} collections from ${manifest.made}.`);
  console.log(withFiles ? `Files: ${result.restored} put back, ${result.kept} were still there.` : "Files were not touched. Run `npm run storage:check` to see whether any are missing.");
}

async function restorePdf(key: string, file: string) {
  const target = { Bucket: documentsEnv.bucket, Key: key };
  try {
    await documentsClient().send(new HeadObjectCommand(target));
    return "kept";
  } catch (error) {
    if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 404) throw new Error("Supabase did not say whether a PDF is there.");
  }
  await documentsClient().send(new PutObjectCommand({ ...target, Body: await readFile(file), ContentType: "application/pdf" }));
  return "restored";
}

const [task, ...words] = process.argv.slice(2);
const [first, second, third] = words;
try {
  if (task === "make" && first && second && words.length === 2) await make(first, second);
  else if (task === "check" && first && words.length === 1) {
    const { collections, files, made } = await check(first);
    console.log(`This backup of ${made} is whole: ${collections.length} collections, ${files.length} files.`);
  } else if (task === "restore" && first && second && (words.length === 2 || (words.length === 3 && third === "files"))) await restore(first, second, third === "files");
  else stop("make DATABASE_NAME FOLDER, check FOLDER, or restore FOLDER DATABASE_NAME [files]. See docs/backup-and-recovery.md.");
} catch (error) {
  // Messages of a driver can hold an address, so only the kind of error is shown.
  const { message, name } = error as Error;
  stop(`Stopped: ${/^Mongo/.test(name) ? `${name}. Is the database reachable, and may this computer connect to it?` : message.replace(/\b[a-z+]+:\/\/\S+/gi, "[address]")}`);
}
process.exit(0);
