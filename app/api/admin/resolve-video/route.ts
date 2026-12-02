import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { isTikTokShortLink, parseVideoLink } from "../../../lib/videos";

// POST /api/admin/resolve-video  { url: "https://vm.tiktok.com/ZS…/" }
// → { kind: "tiktok", id } — follows a TikTok short link (from the app's "Copy link") to the
// full video link. Only TikTok hosts are ever requested.
const TIKTOK_HOST = /(^|\.)tiktok\.com$/;

export const POST = adminRoute(async (req) => {
  const { url } = (await readJson(req)) as { url?: unknown };
  if (typeof url !== "string" || !isTikTokShortLink(url)) return fail("Not a TikTok short link", 400);

  let current = url.trim();
  for (let hop = 0; hop < 5; hop++) {
    const direct = parseVideoLink(current);
    if (direct?.kind === "tiktok") return json(direct);

    const res = await fetch(current, {
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)" },
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    const next = res?.headers.get("location");
    if (!next) break;

    const nextUrl = new URL(next, current);
    if (nextUrl.protocol !== "https:" || !TIKTOK_HOST.test(nextUrl.hostname)) break;
    current = nextUrl.toString();
  }
  return fail("Could not open this TikTok link. Open the video on tiktok.com and copy the full link from the address bar.", 422);
});
