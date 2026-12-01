"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { formatPrice } from "../../../data/catalog";
import BillSettingsModal from "../../_lib/BillSettingsModal";
import { nowLocal, rs } from "../../_lib/billFormat";
import InvoicePreview from "../../_lib/InvoicePreview";
import {
  BILL_STATUSES,
  billTotals,
  PAYMENT_STATUSES,
  useStore,
  type Bill,
  type BillItem,
  type BillStatus,
  type PaymentStatus,
} from "../../_lib/store";
import { btn, Card, Field, inputCls } from "../../_lib/ui";

const newItemId = () => `i${Date.now()}${Math.floor(Math.random() * 1000)}`;
const num = (v: string) => (v === "" ? 0 : Math.max(0, Number(v) || 0));

function BillEditor() {
  const { bills, products, billSettings, saveBill, nextBillId } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("id");
  const existing = editId ? bills.find((b) => b.id === editId) : undefined;

  const [bill, setBill] = useState<Bill>(
    () =>
      existing ?? {
        id: nextBillId(),
        dateTime: nowLocal(),
        customer: { name: "", phone: "", address: "" },
        items: [],
        discount: 0,
        taxPercent: 0,
        delivery: 0,
        advance: 0,
        status: "Pending",
        payment: "Unpaid",
        notes: "",
      },
  );
  const [picker, setPicker] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  if (editId && !existing) {
    return (
      <Card className="p-10 text-center">
        <p className="text-slate-600">Bill <b>{editId}</b> not found.</p>
        <Link href="/dashboard/bills" className={`${btn.primary} mt-4 inline-block`}>Back to bills</Link>
      </Card>
    );
  }

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };
  const patch = (p: Partial<Bill>) => setBill((b) => ({ ...b, ...p }));
  const setCustomer = (k: keyof Bill["customer"], v: string) => setBill((b) => ({ ...b, customer: { ...b.customer, [k]: v } }));
  const setItem = (id: string, p: Partial<BillItem>) =>
    setBill((b) => ({ ...b, items: b.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
  const removeItem = (id: string) => setBill((b) => ({ ...b, items: b.items.filter((i) => i.id !== id) }));
  const moveItem = (idx: number, dir: -1 | 1) =>
    setBill((b) => {
      const j = idx + dir;
      if (j < 0 || j >= b.items.length) return b;
      const items = [...b.items];
      [items[idx], items[j]] = [items[j], items[idx]];
      return { ...b, items };
    });

  const addItem = () => {
    const p = products.find((x) => x.slug === picker);
    const item: BillItem = p
      ? { id: newItemId(), productSlug: p.slug, description: p.name, qty: p.minQty ?? 1, price: p.price }
      : { id: newItemId(), description: "", qty: 1, price: 0 };
    setBill((b) => ({ ...b, items: [...b.items, item] }));
    setPicker("");
  };

  const validate = () => {
    const errs: string[] = [];
    if (!bill.customer.name.trim()) errs.push("Customer name is required");
    if (bill.items.length === 0) errs.push("Add at least one item");
    if (bill.items.some((i) => !i.description.trim())) errs.push("Every item needs a description");
    if (bill.items.some((i) => i.qty < 1)) errs.push("Item quantity must be at least 1");
    if (!bill.dateTime) errs.push("Date & time is required");
    setErrors(errs);
    return errs.length === 0;
  };

  const clean = (): Bill => ({
    ...bill,
    customer: { name: bill.customer.name.trim(), phone: bill.customer.phone.trim(), address: bill.customer.address.trim() },
    items: bill.items.map((i) => ({ ...i, description: i.description.trim() })),
    notes: bill.notes.trim(),
  });

  const save = (thenDownload: boolean) => async () => {
    if (!validate()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const b = clean();
    setBusy(true);
    const ok = await saveBill(b);
    setBusy(false);
    if (!ok) return; // error banner is shown by the store
    if (thenDownload) {
      setBusy(true);
      try {
        const { downloadBillPdf } = await import("../../_lib/billPdf");
        await downloadBillPdf(b, billSettings);
        flash("Saved & PDF downloaded");
      } catch {
        flash("Saved, but PDF failed");
      } finally {
        setBusy(false);
      }
      if (!existing) router.replace(`/dashboard/bills/editor?id=${b.id}`);
    } else {
      router.push("/dashboard/bills");
    }
  };

  const t = billTotals(bill);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/dashboard/bills" className="text-sm font-semibold text-slate-500 hover:text-slate-800">← All bills</Link>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">{existing ? `Edit Bill ${bill.id}` : "Create Bill"}</h1>
          {bill.orderId && (
            <p className="mt-1 text-sm text-slate-600">
              Generated from order <Link href="/dashboard/orders" className="font-semibold text-blue-800 hover:underline">{bill.orderId}</Link>. Products and status follow the order; discount, delivery, advance and payment are set here.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button className={btn.secondary} onClick={() => setSettingsOpen(true)}>⚙ Company Details</button>
          <button className={btn.secondary} onClick={save(false)}>Save</button>
          <button className={`${btn.primary} bg-green-700 hover:bg-green-800`} onClick={save(true)} disabled={busy}>
            {busy ? "Please wait..." : "Save & Download PDF"}
          </button>
        </div>
      </div>

      {errors.length > 0 && (
        <ul className="mb-4 list-inside list-disc rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
        <div className="space-y-6">
          {/* Bill info */}
          <Card className="p-5">
            <h2 className="mb-4 font-bold text-slate-900">Bill Details</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Invoice No.">
                <input className={`${inputCls} bg-slate-50`} value={bill.id} readOnly />
              </Field>
              <Field label="Date & Time *">
                <input type="datetime-local" className={inputCls} value={bill.dateTime} onChange={(e) => patch({ dateTime: e.target.value })} />
              </Field>
              <Field label="Order Status">
                <select className={inputCls} value={bill.status} onChange={(e) => patch({ status: e.target.value as BillStatus })}>
                  {BILL_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Payment">
                <select className={inputCls} value={bill.payment} onChange={(e) => patch({ payment: e.target.value as PaymentStatus })}>
                  {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>
          </Card>

          {/* Customer */}
          <Card className="p-5">
            <h2 className="mb-4 font-bold text-slate-900">Customer</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name *">
                <input className={inputCls} value={bill.customer.name} onChange={(e) => setCustomer("name", e.target.value)} placeholder="Customer or company name" />
              </Field>
              <Field label="Phone">
                <input className={inputCls} value={bill.customer.phone} onChange={(e) => setCustomer("phone", e.target.value)} placeholder="03XX-XXXXXXX" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address">
                  <input className={inputCls} value={bill.customer.address} onChange={(e) => setCustomer("address", e.target.value)} placeholder="Delivery address, city" />
                </Field>
              </div>
            </div>
          </Card>

          {/* Items */}
          <Card className="p-5">
            <h2 className="mb-4 font-bold text-slate-900">Items</h2>

            <div className="mb-4 flex flex-wrap gap-2">
              <select className={`${inputCls} max-w-md flex-1`} value={picker} onChange={(e) => setPicker(e.target.value)}>
                <option value="">— Custom item (type your own) —</option>
                {products.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.name} — {formatPrice(p.price)}</option>
                ))}
              </select>
              <button className={btn.primary} onClick={addItem}>+ Add Item</button>
            </div>

            {bill.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500">
                No items yet. Pick a product (or custom item) and click “Add Item”.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs uppercase text-slate-500">
                    <tr>
                      <th className="pb-2 pr-2">Description</th>
                      <th className="w-24 pb-2 pr-2">Qty</th>
                      <th className="w-32 pb-2 pr-2">Unit Price</th>
                      <th className="w-32 pb-2 pr-2 text-right">Amount</th>
                      <th className="w-24 pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {bill.items.map((it, idx) => (
                      <tr key={it.id} className="align-top">
                        <td className="py-1.5 pr-2">
                          <input className={inputCls} value={it.description} onChange={(e) => setItem(it.id, { description: e.target.value })} placeholder="Item description" />
                        </td>
                        <td className="py-1.5 pr-2">
                          <input type="number" min="1" className={inputCls} value={it.qty} onChange={(e) => setItem(it.id, { qty: Math.floor(num(e.target.value)) })} />
                        </td>
                        <td className="py-1.5 pr-2">
                          <input type="number" min="0" className={inputCls} value={it.price} onChange={(e) => setItem(it.id, { price: num(e.target.value) })} />
                        </td>
                        <td className="py-3.5 pr-2 text-right font-semibold text-slate-900">{rs(it.qty * it.price)}</td>
                        <td className="whitespace-nowrap py-1.5 text-right">
                          <button aria-label="Move up" onClick={() => moveItem(idx, -1)} disabled={idx === 0} className={`${btn.icon} text-slate-500 disabled:opacity-30`}>↑</button>
                          <button aria-label="Move down" onClick={() => moveItem(idx, 1)} disabled={idx === bill.items.length - 1} className={`${btn.icon} text-slate-500 disabled:opacity-30`}>↓</button>
                          <button aria-label="Remove item" onClick={() => removeItem(it.id)} className={`${btn.icon} text-red-600`}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Charges + notes */}
          <Card className="p-5">
            <h2 className="mb-4 font-bold text-slate-900">Charges & Notes</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Discount (Rs.)">
                <input type="number" min="0" className={inputCls} value={bill.discount} onChange={(e) => patch({ discount: num(e.target.value) })} />
              </Field>
              <Field label="Tax (%)">
                <input type="number" min="0" max="100" className={inputCls} value={bill.taxPercent} onChange={(e) => patch({ taxPercent: Math.min(100, num(e.target.value)) })} />
              </Field>
              <Field label="Delivery (Rs.)">
                <input type="number" min="0" className={inputCls} value={bill.delivery} onChange={(e) => patch({ delivery: num(e.target.value) })} />
              </Field>
              <Field label="Advance paid (Rs.)">
                <input type="number" min="0" className={inputCls} value={bill.advance} onChange={(e) => patch({ advance: num(e.target.value) })} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Notes (printed on bill)">
                <textarea rows={3} className={inputCls} value={bill.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Logo details, delivery instructions, etc." />
              </Field>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-x-6 gap-y-1 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900">
              <span>Subtotal: <b>{rs(t.subtotal)}</b></span>
              <span>Total: <b>{rs(t.total)}</b></span>
              {bill.advance > 0 && <span>Balance due: <b>{rs(t.balance)}</b></span>}
            </div>
          </Card>
        </div>

        {/* Live preview */}
        <div className="2xl:sticky 2xl:top-24 2xl:self-start">
          <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Live preview (same as PDF)</p>
          <InvoicePreview bill={bill} settings={billSettings} />
        </div>
      </div>

      {settingsOpen && <BillSettingsModal open onClose={() => setSettingsOpen(false)} />}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[110] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          ✓ {toast}
        </div>
      )}
    </>
  );
}

export default function BillEditorPage() {
  return (
    <Suspense>
      <BillEditor />
    </Suspense>
  );
}
