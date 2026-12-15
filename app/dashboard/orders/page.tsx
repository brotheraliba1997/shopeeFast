"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatPrice } from "../../data/catalog";
import {
  ORDER_STATUSES,
  orderTotal,
  useStore,
  type Order,
  type OrderInput,
  type OrderStatus,
} from "../_lib/store";
import { BulkBar, RowBox, SelectAllBox, useSelection } from "../_lib/bulk";
import { btn, Card, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusBadge } from "../_lib/ui";

type FormItem = { key: string; productSlug: string; name: string; qty: string; price: string };
type Form = {
  customer: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  status: OrderStatus;
  date: string;
  items: FormItem[];
};

const today = () => new Date().toISOString().slice(0, 10);
const newKey = () => `${Date.now()}-${Math.random()}`;

// Unsaved "Create Order" draft. Kept only in the page's memory (not the database, not the
// browser's storage): it survives closing the modal or moving between dashboard pages,
// and is gone after a page refresh, or once the order is created.
let newOrderDraft: Form | null = null;

const isBlank = (f: Form) =>
  !f.customer.trim() && !f.phone.trim() && !f.city.trim() && !f.address.trim() && !f.notes.trim() && f.items.length === 0;

function OrdersPageInner() {
  const { orders, products, createOrder, updateOrder, setOrderStatus, deleteOrder, deleteOrders, generateBill } = useStore();
  const params = useSearchParams();

  const [tab, setTab] = useState<OrderStatus | "All">("All");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null); // order id, or "" for new
  const [form, setForm] = useState<Form | null>(null);
  const [formError, setFormError] = useState("");
  const [picker, setPicker] = useState("");
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<Order | null>(null);
  const [toDelete, setToDelete] = useState<Order | null>(null);
  const [bulkDelete, setBulkDelete] = useState<{ orders: Order[]; all: boolean } | null>(null);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);
  const [openedFromQuery, setOpenedFromQuery] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // While creating a new order, remember the form as it is typed (see newOrderDraft).
  useEffect(() => {
    if (editing === "" && form) newOrderDraft = isBlank(form) ? null : form;
  }, [editing, form]);

  const flash = (msg: string, error = false) => {
    setToast({ msg, error });
    setTimeout(() => setToast(null), error ? 5000 : 2500);
  };

  const productBySlug = (slug: string) => products.find((p) => p.slug === slug);

  const blankForm = (): Form => ({ customer: "", phone: "", city: "", address: "", notes: "", status: "Pending", date: today(), items: [] });

  const openNew = () => {
    // Bring back what was typed before the modal was closed, if anything.
    const draft = newOrderDraft;
    setForm(draft ?? blankForm());
    setDraftRestored(draft !== null);
    setFormError("");
    setPicker("");
    setEditing("");
  };
  const openEdit = (o: Order) => {
    setForm({
      customer: o.customer,
      phone: o.phone,
      city: o.city,
      address: o.address ?? "",
      notes: o.notes ?? "",
      status: o.status,
      date: o.date,
      items: o.items.map((i) => ({ key: newKey(), productSlug: i.productSlug, name: i.name, qty: String(i.qty), price: String(i.price) })),
    });
    setFormError("");
    setPicker("");
    setEditing(o.id);
  };
  const clearDraft = () => {
    newOrderDraft = null;
    setForm(blankForm());
    setDraftRestored(false);
    setFormError("");
    setPicker("");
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
  const setItem = (key: string, patch: Partial<FormItem>) =>
    setForm((f) => (f ? { ...f, items: f.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) } : f));

  const addItem = () => {
    const p = productBySlug(picker);
    if (!p || !form) return;
    if (form.items.some((i) => i.productSlug === p.slug)) {
      setFormError(`"${p.name}" is already in this order — change its quantity instead.`);
      return;
    }
    setFormError("");
    set("items", [...form.items, { key: newKey(), productSlug: p.slug, name: p.name, qty: String(p.minQty ?? 1), price: String(p.price) }]);
    setPicker("");
  };

  // Stock this order may use: current stock + what this order already holds (when editing).
  const existing = editing ? orders.find((o) => o.id === editing) : undefined;
  const available = (slug: string) => {
    const p = productBySlug(slug);
    if (p?.stock == null) return null;
    const heldNow = existing && existing.status !== "Cancelled" ? existing.items.filter((i) => i.productSlug === slug).reduce((s, i) => s + i.qty, 0) : 0;
    return p.stock + heldNow;
  };

  const total = form ? form.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || busy) return;
    if (!form.customer.trim() || !form.phone.trim() || !form.city.trim()) return setFormError("Customer name, phone and city are required.");
    if (form.items.length === 0) return setFormError("Add at least one product.");
    if (form.items.some((i) => !(Number(i.qty) >= 1))) return setFormError("Every quantity must be at least 1.");

    const input: OrderInput = {
      customer: form.customer.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
      status: form.status,
      date: form.date || undefined,
      items: form.items.map((i) => ({ productSlug: i.productSlug, qty: Math.floor(Number(i.qty)), price: Number(i.price) || 0 })),
    };
    setBusy(true);
    const r = editing ? await updateOrder(editing, input) : await createOrder(input);
    setBusy(false);
    if (!r.ok) return setFormError(r.error); // not saved: the draft stays
    if (!editing) newOrderDraft = null; // created: the next "Create Order" starts empty
    flash(editing ? `Order ${r.id} updated` : `Order ${r.id} created · bill ${r.billId} generated`);
    close();
  };

  const q = query.toLowerCase();
  const list = orders.filter(
    (o) =>
      (tab === "All" || o.status === tab) &&
      (!q ||
        o.id.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.phone.includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))),
  );
  const sel = useSelection(list.map((o) => o.id));
  const tabCount = (s: OrderStatus | "All") => (s === "All" ? orders.length : orders.filter((o) => o.status === s).length);

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Website and admin orders. Each order reduces stock and gets its own bill."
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
            placeholder="Search by order #, customer, phone or product..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputCls} max-w-sm`}
          />
        </div>

        <BulkBar
          selected={sel.selected.length}
          total={list.length}
          noun="orders"
          filtered={list.length !== orders.length}
          onDeleteSelected={() => setBulkDelete({ orders: list.filter((o) => sel.isSelected(o.id)), all: false })}
          onDeleteAll={() => setBulkDelete({ orders: list, all: true })}
          onClear={sel.clear}
        />

        {list.length === 0 ? (
          <EmptyState icon="🧾" text="No orders found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-10 py-3 pl-5">
                    <SelectAllBox all={sel.allSelected} some={sel.someSelected} onChange={sel.toggleAll} />
                  </th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Products</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Bill</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((o) => (
                  <tr key={o.id} className={`align-top ${sel.isSelected(o.id) ? "bg-blue-50/60" : "hover:bg-slate-50"}`}>
                    <td className="py-3 pl-5">
                      <RowBox checked={sel.isSelected(o.id)} onChange={() => sel.toggle(o.id)} label={`Select order ${o.id}`} />
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{o.id}</p>
                      <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${o.source === "website" ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-600"}`}>
                        {o.source === "website" ? "WEBSITE" : "ADMIN"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{o.date}</td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{o.customer}</p>
                      <p className="text-xs text-slate-500">{o.phone} · {o.city}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {o.items.slice(0, 2).map((i) => (
                        <p key={i.productSlug} className="max-w-[220px] truncate">
                          {i.name} <span className="text-slate-400">× {i.qty}</span>
                        </p>
                      ))}
                      {o.items.length > 2 && <p className="text-xs text-slate-400">+{o.items.length - 2} more</p>}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{formatPrice(orderTotal(o))}</td>
                    <td className="px-5 py-3">
                      <select
                        aria-label="Change status"
                        value={o.status}
                        onChange={async (e) => {
                          const status = e.target.value as OrderStatus;
                          const r = await setOrderStatus(o, status);
                          flash(r.ok ? `${o.id} marked ${status}` : r.error, !r.ok);
                        }}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3">
                      {o.billId ? (
                        <Link href={`/dashboard/bills/editor?id=${o.billId}`} className="font-semibold text-blue-800 hover:underline">
                          {o.billId}
                        </Link>
                      ) : (
                        <button
                          onClick={async () => {
                            const r = await generateBill(o.id);
                            flash(r.ok ? `Bill ${r.billId} generated for ${o.id}` : r.error, !r.ok);
                          }}
                          className="rounded-md border border-dashed border-blue-300 px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-50"
                        >
                          + Generate Bill
                        </button>
                      )}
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
      <Modal open={viewing !== null} title={`Order ${viewing?.id ?? ""}`} onClose={() => setViewing(null)} wide>
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={viewing.status} />
              <span className="text-slate-500">{viewing.date}</span>
              <span className="text-slate-500">· {viewing.source === "website" ? "Website order" : "Created by admin"}</span>
              {viewing.billId && (
                <Link href={`/dashboard/bills/editor?id=${viewing.billId}`} className="ml-auto font-semibold text-blue-800 hover:underline">
                  Bill {viewing.billId} →
                </Link>
              )}
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="font-semibold text-slate-900">{viewing.customer}</p>
              <p className="text-slate-600">{viewing.phone}</p>
              <p className="text-slate-600">{[viewing.address, viewing.city].filter(Boolean).join(", ")}</p>
            </div>
            <table className="w-full">
              <thead className="text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-2">Product</th>
                  <th className="pb-2 text-center">Qty</th>
                  <th className="pb-2 text-right">Price</th>
                  <th className="pb-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {viewing.items.map((i) => (
                  <tr key={i.productSlug}>
                    <td className="py-2">{i.name}</td>
                    <td className="py-2 text-center">{i.qty}</td>
                    <td className="py-2 text-right">{formatPrice(i.price)}</td>
                    <td className="py-2 text-right font-semibold">{formatPrice(i.qty * i.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-right text-base">
              Total: <b className="text-blue-800">{formatPrice(orderTotal(viewing))}</b>
            </p>
            {viewing.notes && (
              <p className="rounded-lg bg-amber-50 p-3 text-slate-700">
                <b>Notes:</b> {viewing.notes}
              </p>
            )}
          </div>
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
            <button className={btn.primary} type="submit" form="order-form" disabled={busy}>
              {busy ? "Saving..." : editing ? "Save Changes" : "Create Order & Bill"}
            </button>
          </>
        }
      >
        {form && (
          <form id="order-form" onSubmit={submit} className="space-y-5">
            {editing === "" && draftRestored && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                <span>Your unsaved order details were brought back. They are not saved until you click &ldquo;Create Order &amp; Bill&rdquo;.</span>
                <button type="button" onClick={clearDraft} className="font-semibold text-amber-900 underline hover:text-amber-700">
                  Clear form
                </button>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer name *">
                <input className={inputCls} autoFocus value={form.customer} onChange={(e) => set("customer", e.target.value)} />
              </Field>
              <Field label="Phone *">
                <input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="03XX-XXXXXXX" />
              </Field>
              <Field label="City *">
                <input className={inputCls} value={form.city} onChange={(e) => set("city", e.target.value)} />
              </Field>
              <Field label="Date">
                <input type="date" className={inputCls} value={form.date} onChange={(e) => set("date", e.target.value)} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address">
                  <input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} />
                </Field>
              </div>
            </div>

            {/* Products */}
            <div>
              <span className="mb-2 block text-sm font-semibold text-slate-700">Products *</span>
              <div className="mb-3 flex flex-wrap gap-2">
                <select className={`${inputCls} max-w-md flex-1`} value={picker} onChange={(e) => setPicker(e.target.value)}>
                  <option value="">— Choose a product —</option>
                  {products.map((p) => (
                    <option key={p.slug} value={p.slug} disabled={p.stock != null && p.stock <= 0 && !form.items.some((i) => i.productSlug === p.slug)}>
                      {p.name} — {formatPrice(p.price)}
                      {p.stock != null ? ` · stock ${p.stock}` : ""}
                    </option>
                  ))}
                </select>
                <button type="button" className={btn.secondary} onClick={addItem} disabled={!picker}>+ Add</button>
              </div>

              {form.items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-sm text-slate-500">No products yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="text-left text-xs uppercase text-slate-500">
                      <tr>
                        <th className="pb-2 pr-2">Product</th>
                        <th className="w-24 pb-2 pr-2">Qty</th>
                        <th className="w-28 pb-2 pr-2">Price (Rs.)</th>
                        <th className="w-28 pb-2 pr-2 text-right">Amount</th>
                        <th className="w-8 pb-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.map((i) => {
                        const avail = available(i.productSlug);
                        const over = avail != null && (Number(i.qty) || 0) > avail && form.status !== "Cancelled";
                        return (
                          <tr key={i.key} className="align-top">
                            <td className="py-1.5 pr-2">
                              <p className="pt-2 font-medium text-slate-800">{i.name}</p>
                              {avail != null && (
                                <p className={`text-xs ${over ? "font-semibold text-red-600" : "text-slate-500"}`}>
                                  {over ? `Only ${avail} available` : `${avail} available`}
                                </p>
                              )}
                            </td>
                            <td className="py-1.5 pr-2">
                              <input type="number" min="1" className={inputCls} value={i.qty} onChange={(e) => setItem(i.key, { qty: e.target.value })} />
                            </td>
                            <td className="py-1.5 pr-2">
                              <input type="number" min="0" className={inputCls} value={i.price} onChange={(e) => setItem(i.key, { price: e.target.value })} />
                            </td>
                            <td className="py-3.5 pr-2 text-right font-semibold text-slate-900">
                              {formatPrice((Number(i.qty) || 0) * (Number(i.price) || 0))}
                            </td>
                            <td className="py-1.5 text-right">
                              <button
                                type="button"
                                aria-label="Remove product"
                                onClick={() => set("items", form.items.filter((x) => x.key !== i.key))}
                                className={`${btn.icon} text-red-600`}
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" hint={form.status === "Cancelled" ? "Cancelled orders give their stock back." : undefined}>
                <select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value as OrderStatus)}>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Notes">
                <input className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Logo details, delivery time…" />
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900">
              <span>{editing ? "Stock and the bill are updated when you save." : "Saving reduces stock and creates the bill automatically."}</span>
              <span>
                Total: <b>{formatPrice(total)}</b>
              </span>
            </div>

            {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{formError}</p>}
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete order?"
        message={
          <>
            Delete order <b>{toDelete?.id}</b> from {toDelete?.customer}?
            {toDelete?.billId && <> Its bill <b>{toDelete.billId}</b> will be deleted too.</>}
            {toDelete?.status !== "Cancelled" && <> Its products go back into stock.</>} This cannot be undone.
          </>
        }
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const o = toDelete;
          setToDelete(null);
          if (!o) return;
          const r = await deleteOrder(o.id);
          flash(r.ok ? `Order ${o.id} deleted` : r.error, !r.ok);
        }}
      />

      <ConfirmDialog
        open={bulkDelete !== null}
        title={bulkDelete?.all ? "Delete all orders?" : "Delete selected orders?"}
        confirmLabel={`Delete ${bulkDelete?.orders.length ?? 0}`}
        message={
          bulkDelete && (
            <>
              {bulkDelete.all ? (
                <>Delete <b>all {bulkDelete.orders.length}</b> orders{bulkDelete.orders.length !== orders.length ? " shown in this list" : ""}?</>
              ) : (
                <>Delete the <b>{bulkDelete.orders.length}</b> selected order(s)?</>
              )}
              {bulkDelete.orders.some((o) => o.billId) && <> Their bills will be deleted too.</>}
              {bulkDelete.orders.some((o) => o.status !== "Cancelled") && <> Their products go back into stock.</>} This cannot be undone.
            </>
          )
        }
        onCancel={() => setBulkDelete(null)}
        onConfirm={async () => {
          const b = bulkDelete;
          setBulkDelete(null);
          if (!b) return;
          sel.clear();
          const r = await deleteOrders(b.orders.map((o) => o.id));
          if (!r.ok) flash(r.error, true);
          else if (r.failed.length) flash(`${r.deleted} deleted · could not delete: ${r.failed.join(", ")}`, true);
          else flash(`${r.deleted} order(s) deleted`);
        }}
      />

      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[110] max-w-[90vw] -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-lg ${
            toast.error ? "bg-red-600" : "bg-slate-900"
          }`}
        >
          {toast.error ? "⚠ " : "✓ "}
          {toast.msg}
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
