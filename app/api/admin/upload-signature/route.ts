import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { createUploadSignature, UPLOAD_FOLDERS, type UploadFolder } from "../../../lib/server/cloudinary";

// POST /api/admin/upload-signature  { folder: "products" | "banners" }
// → signed parameters the dashboard uses to upload one image directly to Cloudinary.
export const POST = adminRoute(async (req) => {
  const { folder } = (await readJson(req)) as { folder?: string };
  if (!UPLOAD_FOLDERS.includes(folder as UploadFolder)) return fail("Invalid upload folder", 400);
  return json(createUploadSignature(folder as UploadFolder));
});
