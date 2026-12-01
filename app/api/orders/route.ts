// Public checkout: the website cart places an order here (no login needed).
// Prices come from the database; stock is checked and reduced; a bill is created.

import { fail, handleError, json } from "../../lib/server/api";
import { TAGS } from "../../lib/server/data";
import { createOrder } from "../../lib/server/orders";
import { refresh } from "../../lib/server/resources";
import { orderInput } from "../../lib/server/validate";

// Simple spam protection: max 5 orders per IP per 10 minutes (per server instance).
const recent = new Map<string, number[]>();
const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const now = Date.now();
    const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
    if (times.length >= LIMIT) return fail("Too many orders from this connection. Please try again later or contact us on WhatsApp.", 429);

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request", 400);
    const input = orderInput(body, { admin: false });

    const { order, stockChanged } = await createOrder(input, "website");
    if (recent.size > 10000) recent.clear();
    recent.set(ip, [...times, now]);
    if (stockChanged) refresh(TAGS.catalog);

    return json({ id: order.id, items: order.items, total: order.items.reduce((s, i) => s + i.qty * i.price, 0) }, 201);
  } catch (err) {
    return handleError(err);
  }
}
