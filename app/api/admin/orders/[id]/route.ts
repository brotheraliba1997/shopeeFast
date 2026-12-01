import { adminRoute, json, readJson } from "../../../../lib/server/api";
import { TAGS } from "../../../../lib/server/data";
import { deleteOrder, updateOrder } from "../../../../lib/server/orders";
import { refresh } from "../../../../lib/server/resources";
import { orderInput } from "../../../../lib/server/validate";

type Ctx = RouteContext<"/api/admin/orders/[id]">;

// PUT /api/admin/orders/<id> → update (stock adjusted by the difference, bill kept in step)
export const PUT = adminRoute<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params;
  const input = orderInput(await readJson(req), { admin: true });
  const { order, stockChanged } = await updateOrder(id, input);
  if (stockChanged) refresh(TAGS.catalog);
  return json(order);
});

// DELETE /api/admin/orders/<id> → delete (stock put back, its bill deleted)
export const DELETE = adminRoute<Ctx>(async (_req, ctx) => {
  const { id } = await ctx.params;
  const { billId, stockChanged } = await deleteOrder(id);
  if (stockChanged) refresh(TAGS.catalog);
  return json({ ok: true, deletedBill: billId ?? null });
});
