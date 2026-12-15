import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { bulkKeys } from "../../../lib/server/bulk";
import { connectDb } from "../../../lib/server/db";
import { HIDDEN, OrderModel, ProductModel } from "../../../lib/server/models";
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

// DELETE /api/admin/<resource>  body { keys: [...] }  → delete many at once
// (same side effects as deleting one by one; orders use /api/admin/orders for stock + bills)
export const DELETE = adminRoute<Ctx>(async (req, ctx) => {
  const { resource } = await ctx.params;
  const r = RESOURCES[resource];
  if (!r || resource === "orders") return fail("Not found", 404);
  const keys = bulkKeys(await readJson(req));
  await connectDb();

  const res = await r.model.deleteMany({ [r.key]: { $in: keys } });
  if (resource === "collections") {
    await ProductModel.updateMany({ collections: { $in: keys } }, { $pull: { collections: { $in: keys } } });
  }
  if (resource === "bills") {
    // Those orders can get a new bill again ("Generate Bill").
    await OrderModel.updateMany({ billId: { $in: keys } }, { $unset: { billId: "" } });
  }
  refresh(r.tag);
  return json({ ok: true, deleted: res.deletedCount });
});
