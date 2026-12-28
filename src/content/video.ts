/** Rules for videos that the CMS, the website's server and the browser share. The videos themselves stay on YouTube. */

const HOSTS = /^((www|m|music)\.)?youtube\.com$|^(www\.)?youtube-nocookie\.com$/;
const SHORT_HOST = /^(www\.)?youtu\.be$/;
/** These have the length of a video's ID, but stand for a playlist and a channel's broadcast. */
const NOT_VIDEOS = ["videoseries", "live_stream"];

/** The ID of the one video that a YouTube address leads to. Nothing for any other address, or for embed code. */
export function videoId(address: unknown): string | undefined {
  let url: URL;
  try {
    url = new URL(String(address ?? "").trim());
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return undefined;
  const [first, second, ...rest] = url.pathname.split("/").filter(Boolean);
  if (rest.length) return undefined;
  let id: string | undefined;
  if (SHORT_HOST.test(url.hostname)) id = second ? undefined : first;
  else if (!HOSTS.test(url.hostname)) return undefined;
  else if (first === "watch" && !second) id = url.searchParams.getAll("v").length === 1 ? url.searchParams.get("v")! : undefined;
  else if (["embed", "live", "shorts"].includes(first)) id = second;
  return id && /^[\w-]{11}$/.test(id) && !NOT_VIDEOS.includes(id) ? id : undefined;
}

/** The video's page on YouTube. */
export const watchAddress = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/**
 * The player, on the address where YouTube stores nothing until the video
 * plays. It is only loaded after a visitor has asked for it, so it may begin at
 * once. `enablejsapi` lets it report that a video cannot be played.
 */
export const playerAddress = (id: string, origin: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?${new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1", enablejsapi: "1", origin })}`;

/** For the CMS: what is wrong with an address, in words. */
export function videoAddress(value: string | null | undefined) {
  if (!value?.trim() || videoId(value)) return true;
  if (/<\s*iframe|<\s*embed/i.test(value)) return "Paste the address of the video, not its embed code";
  return "Enter the address of one YouTube video, such as https://www.youtube.com/watch?v=… or https://youtu.be/…";
}
