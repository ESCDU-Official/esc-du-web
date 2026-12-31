import { videoId } from "../content/video";

/** Added by newsletters and social networks to follow visitors. They never choose what is shown. */
const TRACKING = /^(utm_\w+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igsh|igshid|_ga|_gl)$/i;
const DRIVE = /^(drive|docs|drive\.usercontent)\.google\.com$/;

/** One Google file has many addresses: to view, to edit, to download, for each signed-in account. */
function driveId(url: URL) {
  if (!DRIVE.test(url.hostname)) return undefined;
  const inPath = url.pathname.match(/\/(?:d|folders)\/([\w-]{20,})(?:\/|$)/)?.[1];
  const asked = /^\/(open|uc|download)$/.test(url.pathname) ? url.searchParams.get("id") : null;
  return inPath ?? (asked && /^[\w-]{20,}$/.test(asked) ? asked : undefined);
}

/**
 * Two sheets of one spreadsheet, or two tabs of one document, can be different
 * resources. The first sheet or tab is what opens anyway.
 */
function drivePart(url: URL) {
  const sheet = url.hash.match(/[#&]gid=(\d+)/)?.[1] ?? url.searchParams.get("gid");
  const tab = url.searchParams.get("tab");
  return `${sheet && sheet !== "0" ? ` sheet ${sheet}` : ""}${tab && tab !== "t.0" ? ` tab ${tab}` : ""}`;
}

/** "%7e" and "%7E" are "~", and "%e0" is "%E0". */
const sameEncoding = (path: string) =>
  path.replace(/%[\da-f]{2}/gi, (code) => {
    const letter = String.fromCharCode(parseInt(code.slice(1), 16));
    return /[\w.~-]/.test(letter) ? letter : code.toUpperCase();
  });

/**
 * The same for two addresses that lead to the same thing, to find an entry that
 * exists already. It is only compared: the link itself is kept as it was typed.
 * Whatever may choose the content stays part of it, such as "?id=7" and "#/chapter-2".
 */
export function linkKey(address: unknown): string | undefined {
  let url: URL;
  try {
    url = new URL(String(address ?? "").trim());
  } catch {
    return undefined;
  }
  if (!/^https?:$/.test(url.protocol)) return undefined;
  const video = url.searchParams.has("list") ? undefined : videoId(url.href.replace(/^http:/, "https:"));
  if (video) return `youtube ${video}`;
  const file = driveId(url);
  if (file) return `google ${file}${drivePart(url)}`;

  let host = url.host.replace(/^www\./, "");
  let path = sameEncoding(url.pathname).replace(/\/+$/, "");
  if (host === "doi.org" || host === "dx.doi.org") {
    host = "doi.org";
    path = path.toLowerCase();
  }
  const kept = [...url.searchParams].filter(([name]) => !TRACKING.test(name)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = kept.length ? `?${new URLSearchParams(kept)}` : "";
  // What follows ":~:" only marks words on the page.
  const fragment = url.hash.replace(/:~:.*$/, "");
  const part = fragment.length > 1 ? fragment : "";
  return `${host}${path}${query}${part}`;
}
