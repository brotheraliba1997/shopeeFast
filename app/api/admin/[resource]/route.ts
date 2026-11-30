import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { connectDb } from "../../../lib/server/db";
import { HIDDEN } from "../../../lib/server/models";
import { refresh, RESOURCES } from "../../../lib/server/resources";

type Ctx = RouteContext<"/api/admin/[resource]">;

// GET /api/admin/<resource>  → list
export const GET = adminRoute<Ctx>(async (_req, ctx) => {
  const r = RESOURCES[(await ctx.params).resource];
  if (!r) return fail("Not found", 404);
  await connectDb();
  return json(await r.model.find({}, HIDDEN).sort(r.sort).lean());
});

// POST /api/admin/<resource>  → create
export const POST = adminRoute<Ctx>(async (req, ctx) => {
  const r = RESOURCES[(await ctx.params).resource];
  if (!r) return fail("Not found", 404);
  const doc = r.validate(await readJson(req));
  await connectDb();
  await r.model.create({ ...doc, ...(r.newOrder ? { order: r.newOrder() } : {}) });
  refresh(r.tag);
  return json(doc, 201);
});
