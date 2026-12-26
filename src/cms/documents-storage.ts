// These two packages belong to @payloadcms/storage-s3, which fixes their version.
import { GetObjectCommand, S3Client, type S3ClientConfig } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { UploadConfig } from "payload";
import type { Document as Pdf } from "@/payload-types";
import { documentsEnv } from "./uploads";

/** A link to a PDF works for this long after the click. */
export const PDF_LINK_SECONDS = 5 * 60;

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
 * in Bangla. Payload has checked access before it calls this. It runs before the
 * official adapter's own handler, which cannot set a name.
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
  const command = new GetObjectCommand({
    Bucket: documentsEnv.bucket,
    Key: `${pdf._objectKey}/${pdf.filename}`,
    ResponseContentDisposition: `inline; filename="${pdf.filename}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
  });
  return new Response(null, {
    headers: { "Cache-Control": "no-store", Location: await getSignedUrl(documentsClient(), command, { expiresIn: PDF_LINK_SECONDS }) },
    status: 302,
  });
};
