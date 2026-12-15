"use client";

// Dashboard data store. Loads everything from /api/admin/data once, then every change is
// shown immediately (optimistic) and saved to the database through the admin API.
// If a save fails, the error is shown and the data is reloaded from the server.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Collection, Product } from "../../data/catalog";
import { defaultBills, defaultContact } from "../../lib/defaults";
import type { Banner, Bill, BillSettings, ContactSettings, Order, OrderStatus } from "../../lib/types";

export * from "../../lib/types";
export const seedContact = defaultContact;
export const seedBillSettings = defaultBills;

export const BANNER_BACKGROUNDS = [
  { label: "Royal Blue", value: "from-blue-900 via-blue-700 to-sky-500" },
  { label: "Indigo", value: "from-indigo-900 via-indigo-700 to-blue-500" },
  { label: "Ocean", value: "from-slate-900 via-blue-800 to-cyan-500" },
  { label: "Teal", value: "from-sky-900 via-sky-700 to-teal-500" },
  { label: "Midnight", value: "from-blue-950 via-blue-800 to-indigo-500" },
  { label: "Sunset", value: "from-orange-600 via-orange-500 to-amber-400" },
  { label: "Emerald", value: "from-emerald-900 via-emerald-700 to-teal-500" },
  { label: "Rose", value: "from-rose-900 via-rose-700 to-pink-500" },
];

export const billTotals = (b: Pick<Bill, "items" | "discount" | "taxPercent" | "delivery" | "advance">) => {
  const subtotal = b.items.reduce((s, i) => s + i.qty * i.price, 0);
  const afterDiscount = Math.max(0, subtotal - b.discount);
  const tax = Math.round((afterDiscount * b.taxPercent) / 100);
  const total = afterDiscount + tax + b.delivery;
  return { subtotal, tax, total, balance: total - b.advance };
};

type Data = {
  user: { email: string; name: string };
  products: Product[];
  collections: Collection[];
  orders: Order[];
  banners: Banner[];
  contact: ContactSettings;
  bills: Bill[];
  billSettings: BillSettings;
};

// ---------- API helper ----------
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error || `Request failed (${res.status})`, res.status);
  return data as T;
}

const enc = encodeURIComponent;

type Store = Data & {
  saveProduct: (p: Product, originalSlug?: string) => Promise<boolean>;
  deleteProduct: (slug: string) => Promise<boolean>;
  deleteProducts: (slugs: string[]) => Promise<boolean>;
  saveCollection: (c: Collection, originalSlug?: string) => Promise<boolean>;
  deleteCollection: (slug: string) => Promise<boolean>;
  reorderCollections: (slugs: string[]) => Promise<boolean>;
  createOrder: (input: OrderInput) => Promise<ServerResult>;
  updateOrder: (id: string, input: OrderInput) => Promise<ServerResult>;
  setOrderStatus: (o: Order, status: OrderStatus) => Promise<ServerResult>;
  deleteOrder: (id: string) => Promise<ServerResult>;
  deleteOrders: (ids: string[]) => Promise<BulkResult>;
  generateBill: (orderId: string) => Promise<ServerResult>;
  saveBanner: (b: Banner) => Promise<boolean>;
  deleteBanner: (id: string) => Promise<boolean>;
  moveBanner: (id: string, dir: -1 | 1) => Promise<boolean>;
  saveContact: (c: ContactSettings) => Promise<boolean>;
  saveBill: (b: Bill) => Promise<boolean>;
  deleteBill: (id: string) => Promise<boolean>;
  deleteBills: (ids: string[]) => Promise<boolean>;
  nextBillId: () => string;
  saveBillSettings: (s: BillSettings) => Promise<boolean>;
};

// What the dashboard sends to create/update an order (the server fills in names and bills).
export type OrderInput = {
  customer: string;
  phone: string;
  city: string;
  address?: string;
  notes?: string;
  status: OrderStatus;
  date?: string;
  items: { productSlug: string; qty: number; price?: number }[];
};

export const orderToInput = (o: Order): OrderInput => ({
  customer: o.customer,
  phone: o.phone,
  city: o.city,
  address: o.address,
  notes: o.notes,
  status: o.status,
  date: o.date,
  items: o.items.map((i) => ({ productSlug: i.productSlug, qty: i.qty, price: i.price })),
});

export type BulkResult = { ok: true; deleted: number; failed: string[] } | { ok: false; error: string };
export type ServerResult = { ok: true; id: string; billId?: string } | { ok: false; error: string };

const StoreContext = createContext<Store | null>(null);

type LoadState = { status: "loading" } | { status: "error"; message: string; code: number } | { status: "ready"; data: Data };

const upsert = <T,>(list: T[], item: T, match: (x: T) => boolean, prepend = false) =>
  list.some(match) ? list.map((x) => (match(x) ? item : x)) : prepend ? [item, ...list] : [...list, item];

export function DashboardStoreProvider({
  children,
  onUnauthorized,
}: {
  children: React.ReactNode;
  onUnauthorized: () => void;
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [syncError, setSyncError] = useState("");
  const [saving, setSaving] = useState(0);

  const load = useCallback(async () => {
    try {
      const data = await api<Data>("GET", "/api/admin/data");
      setState({ status: "ready", data });
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) return onUnauthorized();
      setState({ status: "error", message: err.message, code: err.status ?? 0 });
    }
  }, [onUnauthorized]);

  useEffect(() => {
    // Initial load from the server (external system) — state is set when the request finishes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (state.status === "loading") {
    return <CenterMessage>Loading dashboard...</CenterMessage>;
  }
  if (state.status === "error") {
    return (
      <CenterMessage>
        <p className="text-base font-bold text-slate-900">Could not load dashboard data</p>
        <p className="mt-2 max-w-md text-slate-600">{state.message}</p>
        <button
          onClick={() => {
            setState({ status: "loading" });
            void load();
          }}
          className="mt-4 rounded-lg bg-blue-800 px-4 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </CenterMessage>
    );
  }

  const data = state.data;
  const setData = (fn: (d: Data) => Data) =>
    setState((s) => (s.status === "ready" ? { status: "ready", data: fn(s.data) } : s));

  // Apply the change locally, then save. On failure: show the error and reload real data.
  const run = async (optimistic: (d: Data) => Data, request: () => Promise<unknown>) => {
    setData(optimistic);
    setSaving((n) => n + 1);
    try {
      await request();
      return true;
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) {
        onUnauthorized();
        return false;
      }
      setSyncError(err.message || "Could not save changes");
      await load();
      return false;
    } finally {
      setSaving((n) => n - 1);
    }
  };

  // Server-side changes (orders): call the API, then reload all dashboard data.
  const serverCall = async (request: () => Promise<{ id: string; billId?: string }>): Promise<ServerResult> => {
    setSaving((n) => n + 1);
    try {
      const r = await request();
      await load();
      return { ok: true, ...r };
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) onUnauthorized();
      return { ok: false, error: err.message || 'Could not save' };
    } finally {
      setSaving((n) => n - 1);
    }
  };

  const store: Store = {
    ...data,

    saveProduct: (p, originalSlug) => {
      const key = originalSlug ?? p.slug;
      const exists = data.products.some((x) => x.slug === key);
      return run(
        (d) => ({ ...d, products: upsert(d.products, p, (x) => x.slug === key, true) }),
        () => (exists ? api("PUT", `/api/admin/products/${enc(key)}`, p) : api("POST", "/api/admin/products", p)),
      );
    },

    deleteProduct: (slug) =>
      run(
        (d) => ({ ...d, products: d.products.filter((p) => p.slug !== slug) }),
        () => api("DELETE", `/api/admin/products/${enc(slug)}`),
      ),

    deleteProducts: (slugs) => {
      const gone = new Set(slugs);
      return run(
        (d) => ({ ...d, products: d.products.filter((p) => !gone.has(p.slug)) }),
        () => api("DELETE", "/api/admin/products", { keys: slugs }),
      );
    },

    saveCollection: (c, originalSlug) => {
      const key = originalSlug ?? c.slug;
      const exists = data.collections.some((x) => x.slug === key);
      return run(
        (d) => ({
          ...d,
          collections: upsert(d.collections, c, (x) => x.slug === key),
          products:
            originalSlug && originalSlug !== c.slug
              ? d.products.map((p) => ({ ...p, collections: p.collections.map((s) => (s === originalSlug ? c.slug : s)) }))
              : d.products,
        }),
        () => (exists ? api("PUT", `/api/admin/collections/${enc(key)}`, c) : api("POST", "/api/admin/collections", c)),
      );
    },

    // New order of all collections (by slug) — the store menu and home page follow it.
    reorderCollections: (slugs) => {
      const bySlug = new Map(data.collections.map((c) => [c.slug, c]));
      const collections = slugs.flatMap((s) => bySlug.get(s) ?? []);
      if (collections.length !== data.collections.length) return Promise.resolve(false);
      return run(
        (d) => ({ ...d, collections }),
        () => api("PUT", "/api/admin/reorder", { resource: "collections", keys: slugs }),
      );
    },

    deleteCollection: (slug) =>
      run(
        (d) => ({
          ...d,
          collections: d.collections.filter((c) => c.slug !== slug),
          products: d.products.map((p) => ({ ...p, collections: p.collections.filter((s) => s !== slug) })),
        }),
        () => api("DELETE", `/api/admin/collections/${enc(slug)}`),
      ),

    // Orders also change stock and bills on the server, so after each call the whole
    // dashboard data is reloaded. Errors (e.g. "Not enough stock") are returned to the page.
    createOrder: (input) =>
      serverCall(async () => {
        const r = await api<{ order: Order; billId: string }>("POST", "/api/admin/orders", input);
        return { id: r.order.id, billId: r.billId };
      }),

    updateOrder: (id, input) => serverCall(() => api("PUT", `/api/admin/orders/${enc(id)}`, input).then(() => ({ id }))),

    setOrderStatus: (o, status) =>
      serverCall(() =>
        api("PUT", `/api/admin/orders/${enc(o.id)}`, { ...orderToInput(o), status }).then(() => ({ id: o.id })),
      ),

    deleteOrder: (id) => serverCall(() => api("DELETE", `/api/admin/orders/${enc(id)}`).then(() => ({ id }))),

    // Many orders: stock goes back and bills are deleted on the server, then everything reloads.
    deleteOrders: async (ids) => {
      setSaving((n) => n + 1);
      try {
        const r = await api<{ deleted: number; failed: string[] }>("DELETE", "/api/admin/orders", { keys: ids });
        await load();
        return { ok: true, deleted: r.deleted, failed: r.failed ?? [] };
      } catch (e) {
        const err = e as ApiError;
        if (err.status === 401) onUnauthorized();
        await load();
        return { ok: false, error: err.message || "Could not delete orders" };
      } finally {
        setSaving((n) => n - 1);
      }
    },

    generateBill: (id) =>
      serverCall(async () => {
        const r = await api<{ billId: string }>("POST", `/api/admin/orders/${enc(id)}/bill`);
        return { id, billId: r.billId };
      }),

    saveBanner: (b) => {
      const exists = data.banners.some((x) => x.id === b.id);
      return run(
        (d) => ({ ...d, banners: upsert(d.banners, b, (x) => x.id === b.id) }),
        () => (exists ? api("PUT", `/api/admin/banners/${enc(b.id)}`, b) : api("POST", "/api/admin/banners", b)),
      );
    },

    deleteBanner: (id) =>
      run(
        (d) => ({ ...d, banners: d.banners.filter((b) => b.id !== id) }),
        () => api("DELETE", `/api/admin/banners/${enc(id)}`),
      ),

    moveBanner: (id, dir) => {
      const i = data.banners.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= data.banners.length) return Promise.resolve(false);
      const banners = [...data.banners];
      [banners[i], banners[j]] = [banners[j], banners[i]];
      return run(
        (d) => ({ ...d, banners }),
        () => api("PUT", "/api/admin/reorder", { resource: "banners", keys: banners.map((b) => b.id) }),
      );
    },

    saveContact: (c) =>
      run(
        (d) => ({ ...d, contact: c }),
        () => api("PUT", "/api/admin/settings", { contact: c }),
      ),

    saveBill: (b) => {
      const exists = data.bills.some((x) => x.id === b.id);
      return run(
        (d) => ({ ...d, bills: upsert(d.bills, b, (x) => x.id === b.id, true) }),
        () => (exists ? api("PUT", `/api/admin/bills/${enc(b.id)}`, b) : api("POST", "/api/admin/bills", b)),
      );
    },

    deleteBill: (id) =>
      run(
        (d) => ({
          ...d,
          bills: d.bills.filter((b) => b.id !== id),
          orders: d.orders.map((o) => (o.billId === id ? { ...o, billId: undefined } : o)),
        }),
        () => api("DELETE", `/api/admin/bills/${enc(id)}`),
      ),

    deleteBills: (ids) => {
      const gone = new Set(ids);
      return run(
        (d) => ({
          ...d,
          bills: d.bills.filter((b) => !gone.has(b.id)),
          orders: d.orders.map((o) => (o.billId && gone.has(o.billId) ? { ...o, billId: undefined } : o)),
        }),
        () => api("DELETE", "/api/admin/bills", { keys: ids }),
      );
    },

    nextBillId: () => {
      const max = data.bills.reduce((m, b) => Math.max(m, Number(b.id.replace(/\D/g, "")) || 0), 0);
      return `INV-${String(max + 1).padStart(4, "0")}`;
    },

    saveBillSettings: (s) =>
      run(
        (d) => ({ ...d, billSettings: s }),
        () => api("PUT", "/api/admin/settings", { billSettings: s }),
      ),
  };

  return (
    <StoreContext.Provider value={store}>
      {children}
      {saving > 0 && (
        <div className="fixed right-4 top-20 z-[120] rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold text-white">
          Saving...
        </div>
      )}
      {syncError && (
        <div className="fixed inset-x-4 top-20 z-[120] mx-auto flex max-w-lg items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-lg">
          <span className="flex-1">
            <b>Not saved:</b> {syncError}
          </span>
          <button onClick={() => setSyncError("")} aria-label="Dismiss" className="font-bold">
            ×
          </button>
        </div>
      )}
    </StoreContext.Provider>
  );
}

function CenterMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-slate-50 px-4 text-center text-sm text-slate-500">
      {children}
    </div>
  );
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore must be used inside DashboardStoreProvider");
  return s;
}

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
