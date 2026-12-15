import { adminRoute, json, readJson } from "../../../lib/server/api";
import { bulkKeys } from "../../../lib/server/bulk";
import { TAGS } from "../../../lib/server/data";
import { createOrder, deleteOrder } from "../../../lib/server/orders";
import { refresh } from "../../../lib/server/resources";
import { orderInput } from "../../../lib/server/validate";

// POST /api/admin/orders → create an order (takes stock, creates its bill)
export const POST = adminRoute(async (req) => {
  const input = orderInput(await readJson(req), { admin: true });
  const { order, bill, stockChanged } = await createOrder(input, "admin");
  if (stockChanged) refresh(TAGS.catalog);
  return json({ order, billId: bill.id }, 201);
});

// DELETE /api/admin/orders  body { keys: [order ids] } → delete many orders.
// Each is deleted like a single one (stock put back, its bill deleted); one failing
// (e.g. already deleted) does not stop the rest.
export const DELETE = adminRoute(async (req) => {
  const ids = bulkKeys(await readJson(req));
  let deleted = 0;
  let stockChanged = false;
  const failed: string[] = [];
  for (const id of ids) {
    try {
      const r = await deleteOrder(id);
      deleted++;
      stockChanged ||= r.stockChanged;
    } catch {
      failed.push(id);
    }
  }
  if (stockChanged) refresh(TAGS.catalog);
  return json({ ok: true, deleted, failed });
});
