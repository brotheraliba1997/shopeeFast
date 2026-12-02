// Product videos: an uploaded clip (Cloudinary, max 1 minute) or a YouTube / TikTok link.
// Only the essentials are stored: the Cloudinary URL, or the YouTube / TikTok video ID.

export type ProductVideo =
  | { kind: "upload"; url: string }
  | { kind: "youtube"; id: string }
  | { kind: "tiktok"; id: string };

export const MAX_VIDEOS = 6;
export const MAX_VIDEO_SECONDS = 60;
export const MAX_VIDEO_MB = 100; // Cloudinary free plan limit per video

const CLOUDINARY_VIDEO = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/video\/upload\/(?:v\d+\/)?(.+)\.([a-z0-9]+)$/i;
export const isCloudinaryVideo = (url: string) => CLOUDINARY_VIDEO.test(url);

export const YOUTUBE_ID = /^[\w-]{11}$/;
export const TIKTOK_ID = /^\d{8,25}$/;

// Recognises a YouTube or TikTok link (full links; TikTok short links need resolving first).
export function parseVideoLink(raw: string): ProductVideo | null {
  let url: URL;
  try {
    url = new URL(raw.trim().replace(/^http:\/\//i, "https://"));
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" && YOUTUBE_ID.test(parts[0] ?? "")) return { kind: "youtube", id: parts[0] };
  if (host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && YOUTUBE_ID.test(v)) return { kind: "youtube", id: v };
    if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "") && YOUTUBE_ID.test(parts[1] ?? "")) {
      return { kind: "youtube", id: parts[1] };
    }
  }

  if (host === "tiktok.com") {
    // /@user/video/123…, /@user/photo/123…, /embed/v2/123…, /player/v1/123…, /v/123….html
    const i = parts.findIndex((p) => p === "video" || p === "photo" || p === "v2" || p === "v1" || p === "v");
    const id = i >= 0 ? (parts[i + 1] ?? "").replace(/\.html$/, "") : "";
    if (TIKTOK_ID.test(id)) return { kind: "tiktok", id };
  }
  return null;
}

// TikTok "Share → Copy link" short links (vm.tiktok.com/…, vt.tiktok.com/…, tiktok.com/t/…).
export function isTikTokShortLink(raw: string) {
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, "");
    return host === "vm.tiktok.com" || host === "vt.tiktok.com" || (host === "tiktok.com" && u.pathname.startsWith("/t/"));
  } catch {
    return false;
  }
}

// ---------- playback ----------

// Compressed, browser-friendly MP4 of an uploaded video.
export function videoSrc(url: string) {
  const m = url.match(CLOUDINARY_VIDEO);
  return m ? `https://res.cloudinary.com/${m[1]}/video/upload/q_auto,vc_auto,w_1280,c_limit/${m[2]}.mp4` : url;
}

// Still image (first frame) of an uploaded video.
export function videoPoster(url: string, width = 800) {
  const m = url.match(CLOUDINARY_VIDEO);
  return m ? `https://res.cloudinary.com/${m[1]}/video/upload/so_0,q_auto,c_limit,w_${width}/${m[2]}.jpg` : undefined;
}

export const youtubeEmbed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const tiktokEmbed = (id: string) =>
  `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0&music_info=0&description=0`;

// Thumbnail for a video (TikTok has no stable public thumbnail URL → undefined).
export function videoThumb(v: ProductVideo): string | undefined {
  if (v.kind === "upload") return videoPoster(v.url, 300);
  if (v.kind === "youtube") return youtubeThumb(v.id);
  return undefined;
}

export const videoKey = (v: ProductVideo) => (v.kind === "upload" ? v.url : `${v.kind}:${v.id}`);
