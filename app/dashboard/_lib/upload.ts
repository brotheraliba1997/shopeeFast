"use client";

import { api } from "./store";

export const MAX_UPLOAD_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

type Signature = {
  uploadUrl: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowed_formats: string;
};

export function checkImageFile(file: File): string | null {
  if (!TYPES.includes(file.type)) return `${file.name}: only JPG, PNG, WEBP, GIF or AVIF images are allowed`;
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `${file.name}: image is larger than ${MAX_UPLOAD_MB} MB`;
  return null;
}

// Uploads one image directly to Cloudinary (signed by our server) and returns its https URL.
export async function uploadImage(
  file: File,
  folder: "products" | "banners",
  onProgress?: (percent: number) => void,
): Promise<string> {
  const problem = checkImageFile(file);
  if (problem) throw new Error(problem);

  const sig = await api<Signature>("POST", "/api/admin/upload-signature", { folder });

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  form.append("allowed_formats", sig.allowed_formats);

  // XMLHttpRequest (instead of fetch) so we can show upload progress.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", sig.uploadUrl);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText) as { secure_url?: string; error?: { message?: string } };
        if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) resolve(res.secure_url);
        else reject(new Error(res.error?.message || `Upload failed (${xhr.status})`));
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    xhr.send(form);
  });
}

export function isValidImageLink(s: string) {
  if (s.startsWith("/") && !s.startsWith("//")) return true;
  try {
    return new URL(s).protocol === "https:";
  } catch {
    return false;
  }
}
