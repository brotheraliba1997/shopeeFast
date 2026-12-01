import { adminRoute, fail, json, readJson } from "../../../../lib/server/api";
import { connectDb } from "../../../../lib/server/db";
import { OrderModel, ProductModel } from "../../../../lib/server/models";
import { refresh, RESOURCES, toUpdate } from "../../../../lib/server/resources";

type Ctx = RouteContext<"/api/admin/[resource]/[key]">;

// PUT /api/admin/<resource>/<key>  → update (the key itself may change, e.g. a renamed URL)
export const PUT = adminRoute<Ctx>(async (req, ctx) => {
  const { resource, key } = await ctx.params;
  const r = RESOURCES[resource];
  if (!r) return fail("Not found", 404);
  const doc = r.validate(await readJson(req));
  await connectDb();

  const res = await r.model.updateOne({ [r.key]: key }, toUpdate(doc));
  if (res.matchedCount === 0) return fail("Not found — it may have been deleted", 404);

  // Renamed collection URL → keep products pointing at it.
  const newKey = doc[r.key] as string;
  if (resource === "collections" && newKey !== key) {
    await ProductModel.updateMany({ collections: key }, { $set: { "collections.$": newKey } });
  }
  refresh(r.tag);
  return json(doc);
});

// DELETE /api/admin/<resource>/<key>
export const DELETE = adminRoute<Ctx>(async (_req, ctx) => {
  const { resource, key } = await ctx.params;
  const r = RESOURCES[resource];
  if (!r) return fail("Not found", 404);
  await connectDb();

  const res = await r.model.deleteOne({ [r.key]: key });
  if (res.deletedCount === 0) return fail("Not found", 404);
  if (resource === "collections") {
    await ProductModel.updateMany({ collections: key }, { $pull: { collections: key } });
  }
  if (resource === "bills") {
    // The order can get a new bill again ("Generate Bill").
    await OrderModel.updateMany({ billId: key }, { $unset: { billId: "" } });
  }
  refresh(r.tag);
  return json({ ok: true });
});
