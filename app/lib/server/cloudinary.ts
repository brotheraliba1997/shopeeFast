// Cloudinary signed uploads. The browser uploads the file straight to Cloudinary using a
// short-lived signature from our server, so the API secret never leaves the server and
// large files don't pass through our own API.
// Config: CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>

import { createHash } from "node:crypto";

export const UPLOAD_FOLDERS = ["products", "banners"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,gif,avif";
export const VIDEO_FORMATS = "mp4,mov,webm,m4v";
export type UploadKind = "image" | "video";

export class CloudinaryNotConfiguredError extends Error {
  constructor() {
    super("Image upload is not configured. Add CLOUDINARY_URL to .env.local and restart the server.");
  }
}

export function cloudinaryConfig() {
  const raw = process.env.CLOUDINARY_URL;
  const m = raw?.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!m) throw new CloudinaryNotConfiguredError();
  return { apiKey: m[1], apiSecret: m[2], cloudName: m[3] };
}

// https://cloudinary.com/documentation/authentication_signatures
export function signParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

export function createUploadSignature(folder: UploadFolder, kind: UploadKind = "image") {
  const { apiKey, apiSecret, cloudName } = cloudinaryConfig();
  const params = {
    allowed_formats: kind === "video" ? VIDEO_FORMATS : ALLOWED_FORMATS,
    folder: `shopeefast/${folder}`,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`,
    apiKey,
    ...params,
    signature: signParams(params, apiSecret),
  };
}
