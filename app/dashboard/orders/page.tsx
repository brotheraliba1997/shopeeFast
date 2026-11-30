"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { formatPrice } from "../../data/catalog";
import { ORDER_STATUSES, useStore, type Order, type OrderStatus } from "../_lib/store";
import { btn, Card, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusBadge } from "../_lib/ui";

type Form = {
  customer: string;
  phone: string;
  city: string;
  productSlug: string;
  qty: string;
  status: OrderStatus;
  date: string;
  notes: string;
};

const today = () => new Date().toISOString().slice(0, 10);

function OrdersPageInner() {
  const { orders, products, saveOrder, deleteOrder, nextOrderId } = useStore();
  const params = useSearchParams();

  const [tab, setTab] = useState<OrderStatus | "All">("All");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null); // order id, or "" for new
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [viewing, setViewing] = useState<Order | null>(null);
  const [toDelete, setToDelete] = useState<Order | null>(null);
  const [toast, setToast] = useState("");
  const [openedFromQuery, setOpenedFromQuery] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const openNew = () => {
    setForm({ customer: "", phone: "", city: "", productSlug: products[0]?.slug ?? "", qty: "1", status: "Pending", date: today(), notes: "" });
    setErrors({});
    setEditing("");
  };
  const openEdit = (o: Order) => {
    setForm({ customer: o.customer, phone: o.phone, city: o.city, productSlug: o.productSlug, qty: String(o.qty), status: o.status, date: o.date, notes: o.notes ?? "" });
    setErrors({});
    setEditing(o.id);
  };
  const close = () => {
    setEditing(null);
    setForm(null);
  };

  if (!openedFromQuery && params.get("new") === "1") {
    setOpenedFromQuery(true);
    openNew();
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const selectedProduct = form ? products.find((p) => p.slug === form.productSlug) : undefined;
  const existing = editing ? orders.find((o) => o.id === editing) : undefined;
  // Keep the price the order was placed at when editing (unless the product changes)
  const unitPrice =
    existing && form && existing.productSlug === form.productSlug ? existing.price : (selectedProduct?.price ?? 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const errs: typeof errors = {};
    const qty = Number(form.qty);
    if (!form.customer.trim()) errs.customer = "Customer name is required";
    if (!form.phone.trim()) errs.phone = "Phone is required";
    if (!form.city.trim()) errs.city = "City is required";
    if (!form.productSlug || (!selectedProduct && !existing)) errs.productSlug = "Choose a product";
    if (!(qty >= 1)) errs.qty = "Must be 1 or more";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    saveOrder({
      id: editing || nextOrderId(),
      customer: form.customer.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      productSlug: form.productSlug,
      productName: selectedProduct?.name ?? existing?.productName ?? form.productSlug,
      qty,
      price: unitPrice,
      status: form.status,
      date: form.date || today(),
      notes: form.notes.trim() || undefined,
    });
    flash(editing ? "Order updated" : "Order created");
    close();
  };

  const q = query.toLowerCase();
  const list = orders.filter(
    (o) =>
      (tab === "All" || o.status === tab) &&
      (!q || o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.phone.includes(q)),
  );
  const tabCount = (s: OrderStatus | "All") => (s === "All" ? orders.length : orders.filter((o) => o.status === s).length);

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Track and manage customer orders."
        action={<button className={btn.primary} onClick={openNew}>+ Create Order</button>}
      />

      <Card>
        <div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 pt-4">
          {(["All", ...ORDER_STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setTab(s)}
              className={`-mb-px border-b-2 px-3 pb-3 text-sm font-semibold ${
                tab === s ? "border-blue-800 text-blue-800" : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {s} <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{tabCount(s)}</span>
            </button>
          ))}
        </div>
        <div className="border-b border-slate-100 p-4">
          <input
            type="search"
            placeholder="Search by order #, customer or phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputCls} max-w-sm`}
          />
        </div>

        {list.length === 0 ? (
          <EmptyState icon="🧾" text="No orders found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-semibold text-slate-900">{o.id}</td>
                    <td className="px-5 py-3 text-slate-600">{o.date}</td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{o.customer}</p>
                      <p className="text-xs text-slate-500">{o.phone} · {o.city}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {o.productName} <span className="text-slate-400">× {o.qty}</span>
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{formatPrice(o.qty * o.price)}</td>
                    <td className="px-5 py-3">
                      <select
                        aria-label="Change status"
                        value={o.status}
                        onChange={(e) => {
                          saveOrder({ ...o, status: e.target.value as OrderStatus });
                          flash(`${o.id} marked ${e.target.value}`);
                        }}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <button onClick={() => setViewing(o)} className={`${btn.icon} text-slate-600`}>View</button>
                      <button onClick={() => openEdit(o)} className={`${btn.icon} text-blue-800`}>Edit</button>
                      <button onClick={() => setToDelete(o)} className={`${btn.icon} text-red-600`}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* View */}
      <Modal open={viewing !== null} title={`Order ${viewing?.id ?? ""}`} onClose={() => setViewing(null)}>
        {viewing && (
          <dl className="space-y-3 text-sm">
            {[
              ["Status", <StatusBadge key="s" status={viewing.status} />],
              ["Date", viewing.date],
              ["Customer", viewing.customer],
              ["Phone", viewing.phone],
              ["City", viewing.city],
              ["Product", viewing.productName],
              ["Quantity", viewing.qty],
              ["Unit price", formatPrice(viewing.price)],
              ["Total", <b key="t">{formatPrice(viewing.qty * viewing.price)}</b>],
              ["Notes", viewing.notes || "—"],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">{k}</dt>
                <dd className="text-right text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      {/* Create / Edit */}
      <Modal
        open={editing !== null && form !== null}
        title={editing ? `Edit Order ${editing}` : "Create Order"}
        onClose={close}
        wide
        footer={
          <>
            <button className={btn.secondary} onClick={close}>Cancel</button>
            <button className={btn.primary} type="submit" form="order-form">
              {editing ? "Save Changes" : "Create Order"}
            </button>
          </>
        }
      >
        {form && (
          <form id="order-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer name *" error={errors.customer}>
              <input className={inputCls} autoFocus value={form.customer} onChange={(e) => set("customer", e.target.value)} />
            </Field>
            <Field label="Phone *" error={errors.phone}>
              <input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="03XX-XXXXXXX" />
            </Field>
            <Field label="City *" error={errors.city}>
              <input className={inputCls} value={form.city} onChange={(e) => set("city", e.target.value)} />
            </Field>
            <Field label="Date">
              <input type="date" className={inputCls} value={form.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Product *" error={errors.productSlug}>
                <select className={inputCls} value={form.productSlug} onChange={(e) => set("productSlug", e.target.value)}>
                  {existing && !products.some((p) => p.slug === existing.productSlug) && (
                    <option value={existing.productSlug}>{existing.productName} (deleted)</option>
                  )}
                  {products.map((p) => (
                    <option key={p.slug} value={p.slug}>{p.name} — {formatPrice(p.price)}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Quantity *" error={errors.qty} hint={selectedProduct?.minQty ? `Product minimum: ${selectedProduct.minQty}` : undefined}>
              <input type="number" min="1" className={inputCls} value={form.qty} onChange={(e) => set("qty", e.target.value)} />
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value as OrderStatus)}>
                {ORDER_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notes">
                <textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Logo details, delivery address, etc." />
              </Field>
            </div>
            <div className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900 sm:col-span-2">
              Total: <b>{formatPrice(unitPrice * (Number(form.qty) || 0))}</b>
              <span className="text-blue-700"> ({formatPrice(unitPrice)} × {Number(form.qty) || 0})</span>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete order?"
        message={<>Delete order <b>{toDelete?.id}</b> from {toDelete?.customer}? This cannot be undone.</>}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteOrder(toDelete.id);
          setToDelete(null);
          flash("Order deleted");
        }}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[110] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          ✓ {toast}
        </div>
      )}
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersPageInner />
    </Suspense>
  );
}
