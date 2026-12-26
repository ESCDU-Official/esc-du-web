import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { v2 as cloudinary } from "cloudinary";
import type { Payload } from "payload";
import { documentsClient } from "./documents-storage";
import { cloudinaryEnv, documentsEnv, type UploadSlug } from "./uploads";

/** Every file key in both services, without extensions, as "<object key>/<name>". */
async function storedKeys(): Promise<Record<UploadSlug, string[]>> {
  const media: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await cloudinary.api.resources_by_asset_folder(cloudinaryEnv.folder, {
      cloud_name: cloudinaryEnv.cloudName,
      api_key: cloudinaryEnv.apiKey,
      api_secret: cloudinaryEnv.apiSecret,
      max_results: 500,
      next_cursor: cursor,
    });
    media.push(...page.resources.map(({ public_id }: { public_id: string }) => public_id.replace(`${cloudinaryEnv.folder}/`, "")));
    cursor = page.next_cursor;
  } while (cursor);

  const documents: string[] = [];
  let token: string | undefined;
  do {
    const page = await documentsClient().send(new ListObjectsV2Command({ Bucket: documentsEnv.bucket, ContinuationToken: token }));
    documents.push(...(page.Contents ?? []).map(({ Key }) => String(Key).replace(/\.pdf$/, "")));
    token = page.NextContinuationToken;
  } while (token);
  return { media, documents };
}

/** Reports files without a record and records without a file. It changes nothing. */
export async function checkStorage(payload: Payload) {
  const stored = await storedKeys();
  const report = {} as Record<UploadSlug, { missing: string[]; unused: string[] }>;
  for (const collection of ["media", "documents"] as const) {
    const { docs } = await payload.find({ collection, depth: 0, draft: true, pagination: false, showHiddenFields: true, trash: true });
    const known = docs.flatMap((doc) => (doc._objectKey ? [`${doc._objectKey}/${doc.filename?.replace(/\.\w+$/, "")}`] : []));
    report[collection] = {
      missing: known.filter((key) => !stored[collection].includes(key)),
      unused: stored[collection].filter((key) => !known.includes(key)),
    };
  }
  return report;
}
