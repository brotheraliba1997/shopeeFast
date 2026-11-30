import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { connectDb } from "../../../lib/server/db";
import { refresh, RESOURCES } from "../../../lib/server/resources";

// PUT /api/admin/reorder  { resource: "banners", keys: ["b2", "b1", ...] }
export const PUT = adminRoute(async (req) => {
  const body = (await readJson(req)) as { resource?: string; keys?: unknown };
  const r = body.resource === "banners" || body.resource === "collections" ? RESOURCES[body.resource] : undefined;
  if (!r) return fail("Unsupported resource", 400);
  if (!Array.isArray(body.keys) || body.keys.length > 500 || !body.keys.every((k) => typeof k === "string")) {
    return fail("keys must be a list of IDs", 400);
  }
  await connectDb();
  await r.model.bulkWrite(
    (body.keys as string[]).map((k, i) => ({ updateOne: { filter: { [r.key]: k }, update: { $set: { order: i } } } })),
  );
  refresh(r.tag);
  return json({ ok: true });
});
