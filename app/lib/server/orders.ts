// Orders, stock and bills — kept in step with each other.
//
// • Creating an order reduces product stock and creates its bill (all in one transaction).
// • Cancelling an order puts the stock back; un-cancelling takes it again.
// • Editing an order's products adjusts stock by the difference and updates its bill.
// • Deleting an order puts the stock back and deletes its bill.
// Products without a stock number are not tracked (unlimited).

import mongoose, { type ClientSession } from "mongoose";
import {
  BILL_STATUS_FOR_ORDER,
  type Bill,
  type Order,
  type OrderItem,
  type OrderStatus,
} from "../types";
import { connectDb } from "./db";
import { BillModel, CounterModel, OrderModel, ProductModel } from "./models";
import { ValidationError, type OrderInput } from "./validate";

export class NotFoundError extends Error {}

type ProductRow = { slug: string; name: string; price: number; minQty?: number; stock?: number };

// ---------- helpers ----------

// Pakistan time, as used for order dates and bill date/time.
function nowPk() {
  const d = new Date(Date.now() + 5 * 60 * 60 * 1000); // UTC+5, no DST
  const iso = d.toISOString();
  return { date: iso.slice(0, 10), dateTime: iso.slice(0, 16) };
}

// Next order / bill number. The counter starts after the highest existing number.
async function nextId(kind: "order" | "bill", session: ClientSession) {
  const exists = await CounterModel.exists({ _id: kind }).session(session);
  if (!exists) {
    const docs: { id: string }[] =
      kind === "order"
        ? await OrderModel.find({}, { id: 1 }).session(session).lean()
        : await BillModel.find({}, { id: 1 }).session(session).lean();
    const max = docs.reduce((m, d) => Math.max(m, Number(String(d.id).replace(/\D/g, "")) || 0), kind === "order" ? 1000 : 0);
    await CounterModel.updateOne({ _id: kind }, { $setOnInsert: { seq: max } }, { upsert: true, session });
  }
  // Skip numbers already taken (e.g. a bill the admin created by hand in the Bills page).
  for (let tries = 0; tries < 100; tries++) {
    const c = await CounterModel.findOneAndUpdate({ _id: kind }, { $inc: { seq: 1 } }, { new: true, session }).lean();
    const n = c!.seq;
    const candidate = kind === "order" ? `SF-${n}` : `INV-${String(n).padStart(4, "0")}`;
    const taken =
      kind === "order"
        ? await OrderModel.exists({ id: candidate }).session(session)
        : await BillModel.exists({ id: candidate }).session(session);
    if (!taken) return candidate;
  }
  throw new Error(`Could not find a free ${kind} number`);
}

// Older orders stored a single product; turn them into the items list.
export function normalizeOrder(raw: Record<string, unknown>): Order {
  const o = raw as unknown as Order & { productSlug?: string; productName?: string; qty?: number; price?: number };
  const items: OrderItem[] =
    Array.isArray(o.items) && o.items.length
      ? o.items
      : o.productSlug
        ? [{ productSlug: o.productSlug, name: o.productName ?? o.productSlug, qty: o.qty ?? 1, price: o.price ?? 0 }]
        : [];
  return {
    id: o.id,
    customer: o.customer,
    phone: o.phone,
    city: o.city,
    address: o.address,
    items,
    status: o.status,
    date: o.date,
    notes: o.notes,
    source: o.source ?? "admin",
    billId: o.billId,
  };
}

const active = (status: OrderStatus) => status !== "Cancelled";

// Quantity per product for an order that holds stock (cancelled orders hold none).
function held(items: OrderItem[], status: OrderStatus) {
  const m = new Map<string, number>();
  if (active(status)) for (const i of items) m.set(i.productSlug, (m.get(i.productSlug) ?? 0) + i.qty);
  return m;
}

// Apply stock changes: positive = take from stock, negative = put back.
async function applyStock(change: Map<string, number>, products: Map<string, ProductRow>, session: ClientSession) {
  for (const [slug, qty] of change) {
    if (qty === 0) continue;
    const p = products.get(slug);
    if (!p || p.stock == null) continue; // not tracked
    if (qty > 0) {
      const res = await ProductModel.updateOne(
        { slug, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { session },
      );
      if (res.modifiedCount === 0) {
        const fresh = await ProductModel.findOne({ slug }, { stock: 1 }).session(session).lean();
        throw new ValidationError(`Not enough stock for "${p.name}" — only ${fresh?.stock ?? 0} left`);
      }
    } else {
      await ProductModel.updateOne({ slug, stock: { $ne: null } }, { $inc: { stock: -qty } }, { session });
    }
  }
}

async function loadProducts(slugs: string[], session: ClientSession) {
  const rows = await ProductModel.find(
    { slug: { $in: slugs } },
    { _id: 0, slug: 1, name: 1, price: 1, minQty: 1, stock: 1 },
  )
    .session(session)
    .lean<ProductRow[]>();
  return new Map(rows.map((p) => [p.slug, p]));
}

// Turn input items into order items using product data from the database.
function buildItems(input: OrderInput, products: Map<string, ProductRow>, opts: { admin: boolean; previous?: OrderItem[] }) {
  return input.items.map((it) => {
    const p = products.get(it.productSlug);
    const prev = opts.previous?.find((x) => x.productSlug === it.productSlug);
    if (!p && !prev) throw new ValidationError(`Product "${it.productSlug}" no longer exists`);
    if (!opts.admin && p?.minQty && it.qty < p.minQty) {
      throw new ValidationError(`Minimum order for "${p.name}" is ${p.minQty} pieces`);
    }
    return {
      productSlug: it.productSlug,
      name: p?.name ?? prev!.name,
      qty: it.qty,
      // Website: always the current database price. Admin: may set a custom price.
      price: opts.admin ? (it.price ?? prev?.price ?? p!.price) : p!.price,
    };
  });
}

const billItems = (items: OrderItem[]) =>
  items.map((i, n) => ({ id: `i${n + 1}`, productSlug: i.productSlug, description: i.name, qty: i.qty, price: i.price }));

const billCustomer = (o: Pick<Order, "customer" | "phone" | "city" | "address">) => ({
  name: o.customer,
  phone: o.phone,
  address: [o.address, o.city].filter(Boolean).join(", "),
});

async function withTransaction<T>(fn: (s: ClientSession) => Promise<T>): Promise<T> {
  await connectDb();
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

// ---------- operations ----------

export async function createOrder(input: OrderInput, source: "website" | "admin") {
  return withTransaction(async (session) => {
    const products = await loadProducts(input.items.map((i) => i.productSlug), session);
    const items = buildItems(input, products, { admin: source === "admin" });
    await applyStock(held(items, input.status), products, session);

    const { date, dateTime } = nowPk();
    const orderId = await nextId("order", session);
    const billId = await nextId("bill", session);

    const order: Order = {
      id: orderId,
      customer: input.customer,
      phone: input.phone,
      city: input.city,
      address: input.address,
      items,
      status: input.status,
      date: input.date ?? date,
      notes: input.notes,
      source,
      billId,
    };
    const bill: Bill = {
      id: billId,
      orderId,
      dateTime,
      customer: billCustomer(order),
      items: billItems(items),
      discount: 0,
      taxPercent: 0,
      delivery: 0,
      advance: 0,
      status: BILL_STATUS_FOR_ORDER[order.status],
      payment: "Unpaid",
      notes: input.notes ?? "",
    };
    await OrderModel.create([order], { session });
    await BillModel.create([bill], { session });
    return { order, bill, stockChanged: [...products.values()].some((p) => p.stock != null) };
  });
}

export async function updateOrder(id: string, input: OrderInput) {
  return withTransaction(async (session) => {
    const raw = await OrderModel.findOne({ id }).session(session).lean();
    if (!raw) throw new NotFoundError();
    const old = normalizeOrder(raw as Record<string, unknown>);

    const slugs = [...new Set([...old.items, ...input.items].map((i) => i.productSlug))];
    const products = await loadProducts(slugs, session);
    const items = buildItems(input, products, { admin: true, previous: old.items });

    // Stock: difference between what the order held before and what it holds now.
    const before = held(old.items, old.status);
    const after = held(items, input.status);
    const change = new Map<string, number>();
    for (const s of new Set([...before.keys(), ...after.keys()])) change.set(s, (after.get(s) ?? 0) - (before.get(s) ?? 0));
    // Put stock back first, then take, so swapping quantities never fails needlessly.
    const back = new Map([...change].filter(([, q]) => q < 0));
    const take = new Map([...change].filter(([, q]) => q > 0));
    await applyStock(back, products, session);
    await applyStock(take, products, session);

    const order: Order = {
      ...old,
      customer: input.customer,
      phone: input.phone,
      city: input.city,
      address: input.address,
      items,
      status: input.status,
      date: input.date ?? old.date,
      notes: input.notes,
    };
    await OrderModel.replaceOne({ id }, order, { session });

    // Keep its bill in step (discount, delivery, advance and payment stay as set on the bill).
    if (order.billId) {
      await BillModel.updateOne(
        { id: order.billId },
        { $set: { customer: billCustomer(order), items: billItems(items), status: BILL_STATUS_FOR_ORDER[order.status] } },
        { session },
      );
    }
    return { order, stockChanged: [...change.values()].some((q) => q !== 0) };
  });
}

export async function deleteOrder(id: string) {
  return withTransaction(async (session) => {
    const raw = await OrderModel.findOne({ id }).session(session).lean();
    if (!raw) throw new NotFoundError();
    const old = normalizeOrder(raw as Record<string, unknown>);
    const products = await loadProducts(old.items.map((i) => i.productSlug), session);
    const back = new Map([...held(old.items, old.status)].map(([s, q]) => [s, -q]));
    await applyStock(back, products, session);
    await OrderModel.deleteOne({ id }, { session });
    if (old.billId) await BillModel.deleteOne({ id: old.billId }, { session });
    return { billId: old.billId, stockChanged: back.size > 0 };
  });
}

// For orders that have no bill yet (e.g. made before bills were linked to orders).
export async function generateBill(id: string) {
  return withTransaction(async (session) => {
    const raw = await OrderModel.findOne({ id }).session(session).lean();
    if (!raw) throw new NotFoundError();
    const order = normalizeOrder(raw as Record<string, unknown>);
    if (order.billId && (await BillModel.exists({ id: order.billId }).session(session))) {
      return { billId: order.billId, created: false };
    }
    const billId = await nextId("bill", session);
    const bill: Bill = {
      id: billId,
      orderId: order.id,
      dateTime: `${order.date}T${nowPk().dateTime.slice(11, 16)}`,
      customer: billCustomer(order),
      items: billItems(order.items),
      discount: 0,
      taxPercent: 0,
      delivery: 0,
      advance: 0,
      status: BILL_STATUS_FOR_ORDER[order.status],
      payment: "Unpaid",
      notes: order.notes ?? "",
    };
    await BillModel.create([bill], { session });
    await OrderModel.updateOne({ id }, { $set: { billId } }, { session });
    return { billId, created: true };
  });
}
