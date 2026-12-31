// These two packages belong to @payloadcms/storage-s3, which fixes their version.
import { GetObjectCommand, S3Client, type S3ClientConfig } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { PayloadRequest, UploadConfig } from "payload";
import type { Document as Pdf } from "@/payload-types";
import { documentsEnv } from "./uploads";

/** A link to a PDF works for this long after the click. Taking the PDF offline does not end a link that was already given out. */
export const PDF_LINK_SECONDS = 5 * 60;
/**
 * The same for the PDF of a published volume, Digest edition or resource. Browsers load a long PDF in
 * parts while someone reads it, and every part asks for the link again, so a
 * long one would stop loading after five minutes.
 */
const READING_LINK_SECONDS = 60 * 60;

/** Asked of the public records, so a draft, also of something published, never gets the longer time. */
async function linkSeconds(req: PayloadRequest, id: string) {
  const published = { _status: { equals: "published" } };
  const { totalDocs: isPublic } = await req.payload.count({ collection: "documents", req, where: { and: [{ id: { equals: id } }, published] } });
  if (!isPublic) return PDF_LINK_SECONDS;
  for (const collection of ["publications", "monthly-digest", "resources"] as const) {
    const { totalDocs } = await req.payload.count({ collection, req, where: { and: [{ pdf: { equals: id } }, published] } });
    if (totalDocs) return READING_LINK_SECONDS;
  }
  return PDF_LINK_SECONDS;
}

export const s3Config: S3ClientConfig = {
  credentials: { accessKeyId: documentsEnv.accessKeyId, secretAccessKey: documentsEnv.secretAccessKey },
  endpoint: documentsEnv.endpoint,
  region: documentsEnv.region,
  forcePathStyle: true,
  // Supabase does not implement the newer automatic checksums.
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
};

let client: S3Client | undefined;
export const documentsClient = () => (client ??= new S3Client(s3Config));

/**
 * Opens a PDF through a short-lived private link, under its title, which may be
 * in Bangla. With "?download=1" the browser saves it instead. Payload has
 * checked access before it calls this. It runs before the official adapter's
 * own handler, which cannot set a name.
 */
export const openDocument: NonNullable<UploadConfig["handlers"]>[number] = async (req, { doc, params }) => {
  // While an upload is being checked there is no record yet: leave that to the official adapter.
  if ("clientUploadContext" in params) return undefined as unknown as Response;
  const pdf = (doc ??
    (
      await req.payload.find({
        collection: "documents",
        depth: 0,
        draft: true,
        limit: 1,
        overrideAccess: false,
        req,
        where: { filename: { equals: params.filename } },
      })
    ).docs[0]) as Pdf | undefined;
  if (!pdf?._objectKey) return new Response(null, { status: 404 });
  const name = `${pdf.title?.trim() || "document"}.pdf`.replace(/[\\/:*?"<>|]+/g, " ");
  const show = req.searchParams.get("download") === "1" ? "attachment" : "inline";
  const command = new GetObjectCommand({
    Bucket: documentsEnv.bucket,
    Key: `${pdf._objectKey}/${pdf.filename}`,
    ResponseContentDisposition: `${show}; filename="${pdf.filename}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
  });
  return new Response(null, {
    headers: { "Cache-Control": "no-store", Location: await getSignedUrl(documentsClient(), command, { expiresIn: await linkSeconds(req, pdf.id) }) },
    status: 302,
  });
};
