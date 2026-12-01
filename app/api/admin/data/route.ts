import { adminRoute, json } from "../../../lib/server/api";
import { connectDb } from "../../../lib/server/db";
import { defaultBills, defaultContact } from "../../../lib/defaults";
import { HIDDEN, SettingsModel } from "../../../lib/server/models";
import { normalizeOrder } from "../../../lib/server/orders";
import { RESOURCES } from "../../../lib/server/resources";

// GET /api/admin/data → everything the dashboard needs, in one request.
export const GET = adminRoute(async (_req, _ctx, session) => {
  await connectDb();
  const list = (name: string) => {
    const r = RESOURCES[name];
    return r.model.find({}, HIDDEN).sort(r.sort).lean();
  };
  const [products, collections, orders, bills, banners, settings] = await Promise.all([
    list("products"),
    list("collections"),
    list("orders"),
    list("bills"),
    list("banners"),
    SettingsModel.findById("site").lean(),
  ]);
  return json({
    user: { email: session.email, name: session.name },
    products,
    collections,
    orders: (orders as Record<string, unknown>[]).map(normalizeOrder),
    bills,
    banners,
    contact: settings?.contact ?? defaultContact(),
    billSettings: settings?.billSettings ?? defaultBills(),
  });
});
