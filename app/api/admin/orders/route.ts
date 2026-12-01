import { adminRoute, json, readJson } from "../../../lib/server/api";
import { TAGS } from "../../../lib/server/data";
import { createOrder } from "../../../lib/server/orders";
import { refresh } from "../../../lib/server/resources";
import { orderInput } from "../../../lib/server/validate";

// POST /api/admin/orders → create an order (takes stock, creates its bill)
export const POST = adminRoute(async (req) => {
  const input = orderInput(await readJson(req), { admin: true });
  const { order, bill, stockChanged } = await createOrder(input, "admin");
  if (stockChanged) refresh(TAGS.catalog);
  return json({ order, billId: bill.id }, 201);
});
