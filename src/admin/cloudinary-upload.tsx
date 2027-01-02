"use client";

import { createClientUploadHandler } from "@payloadcms/plugin-cloud-storage/client";

const messageFrom = async (response: Response, fallback: string) => {
  const body = await response.json().catch(() => null);
  return body?.errors?.[0]?.message ?? body?.error?.message ?? fallback;
};

/** Without a connection the browser only says "Failed to fetch". */
const send = (url: string, init: RequestInit) =>
  fetch(url, init).catch(() => {
    throw new Error("The image was not uploaded. Check your internet connection and try again.");
  });

/** Sends an image from the browser straight to Cloudinary, with a signature from our server. */
export const CloudinaryUploadHandler = createClientUploadHandler({
  handler: async ({ apiRoute, collectionSlug, file, serverHandlerPath, serverURL, updateFilename }) => {
    const signed = await send(`${serverURL}${apiRoute}${serverHandlerPath}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionSlug, filename: file.name, filesize: file.size, mimeType: file.type }),
    });
    if (!signed.ok) throw new Error(await messageFrom(signed, "The upload was refused."));
    const { clientUploadContext, fields, filename, url } = await signed.json();
    updateFilename(filename);

    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) form.append(name, String(value));
    form.append("file", file);
    const uploaded = await send(url, { method: "POST", body: form });
    if (!uploaded.ok) throw new Error(await messageFrom(uploaded, "The image could not be uploaded. Please try again."));
    return clientUploadContext;
  },
});
