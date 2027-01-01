/*
 * One line of JSON for each thing that went wrong on the server, so that the
 * hosting's log can be searched. It never holds an address with its query, a
 * cookie, a header, a form, or the text of a visitor.
 */

/** Takes out what a message of a driver or a service could contain. */
export const withoutSecrets = (text: string) =>
  text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]+/gi, "[address]")
    .replace(/\b[\w.-]+\.(?:mongodb\.net|supabase\.(?:co|com)|cloudinary\.com)(?::\d+)?\b/gi, "[service]")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b/g, "[address]")
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/\b(?:eyJ[\w-]+\.[\w-]+\.[\w-]+|[A-Za-z0-9+/_-]{32,})\b/g, "[hidden]")
    .slice(0, 300);

export function logProblem(event: string, details: Record<string, string | number | undefined>) {
  console.error(JSON.stringify({ level: "error", event, ...details, deployment: process.env.VERCEL_DEPLOYMENT_ID, commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) }));
}
