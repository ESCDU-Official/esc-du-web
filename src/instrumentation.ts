import type { Instrumentation } from "next";
import { logProblem, withoutSecrets } from "@/lib/server-log";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { missingSettings } = await import("./cms/environment");
  const missing = missingSettings();
  // Names only. The website still starts, so that what does work can be seen.
  if (missing.length) logProblem("settings", { message: missing.join("; ") });
}

/** Every error that reached Next.js. `digest` is the number that a visitor sees on the error page. */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const { code, digest, message, name } = (typeof error === "object" && error ? error : { message: String(error) }) as { code?: unknown; digest?: unknown; message?: unknown; name?: unknown };
  logProblem("request", {
    digest: digest ? String(digest) : undefined,
    name: name ? String(name) : undefined,
    code: code ? String(code) : undefined,
    message: withoutSecrets(String(message ?? "")),
    method: request.method,
    // The pattern, such as /blog/[slug]: what was asked for is not written down.
    route: context.routePath,
    type: context.routeType,
    revalidating: context.revalidateReason,
  });
};
