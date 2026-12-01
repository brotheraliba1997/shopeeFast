// Image helpers.
//
// Cloudinary images are resized/compressed by Cloudinary itself (via URL transformations),
// so the browser downloads them straight from Cloudinary's CDN in the right size and
// format (WebP/AVIF). Nothing passes through our own server — this avoids the slow
// "download 2 MB original → resize on server" step that was timing out.

const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/;

export const isCloudinary = (src: string) => CLOUDINARY.test(src);

// Resized version of a Cloudinary image (other images are returned unchanged).
export function cloudinaryUrl(src: string, width: number, quality?: number) {
  const m = src.match(CLOUDINARY);
  if (!m) return src;
  const q = quality ? `q_${quality}` : "q_auto";
  return `https://res.cloudinary.com/${m[1]}/image/upload/f_auto,${q},c_limit,w_${Math.round(width)}/${m[2]}`;
}

