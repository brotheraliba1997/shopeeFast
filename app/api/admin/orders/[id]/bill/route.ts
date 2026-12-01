import { adminRoute, json } from "../../../../../lib/server/api";
import { generateBill } from "../../../../../lib/server/orders";

type Ctx = RouteContext<"/api/admin/orders/[id]/bill">;

// POST /api/admin/orders/<id>/bill → create the bill for an order that has none
export const POST = adminRoute<Ctx>(async (_req, ctx) => {
  const { id } = await ctx.params;
  return json(await generateBill(id));
});
