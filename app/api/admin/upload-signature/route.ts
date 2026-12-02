import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { createUploadSignature, UPLOAD_FOLDERS, type UploadFolder } from "../../../lib/server/cloudinary";

// POST /api/admin/upload-signature  { folder: "products" | "banners", kind?: "image" | "video" }
// → signed parameters the dashboard uses to upload one file directly to Cloudinary.
export const POST = adminRoute(async (req) => {
  const { folder, kind = "image" } = (await readJson(req)) as { folder?: string; kind?: string };
  if (!UPLOAD_FOLDERS.includes(folder as UploadFolder)) return fail("Invalid upload folder", 400);
  if (kind !== "image" && kind !== "video") return fail("Invalid upload type", 400);
  return json(createUploadSignature(folder as UploadFolder, kind));
});
