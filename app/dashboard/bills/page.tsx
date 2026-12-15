"use client";

import Link from "next/link";
import { useState } from "react";
import BillSettingsModal from "../_lib/BillSettingsModal";
import { BulkBar, RowBox, SelectAllBox, useSelection } from "../_lib/bulk";
import { rs, splitDateTime } from "../_lib/billFormat";
import { BILL_STATUSES, billTotals, useStore, type Bill, type BillStatus } from "../_lib/store";
import { btn, Card, ConfirmDialog, EmptyState, inputCls, PageHeader, StatusBadge } from "../_lib/ui";

export default function BillsPage() {
  const { bills, billSettings, saveBill, deleteBill, deleteBills, nextBillId } = useStore();
  const [tab, setTab] = useState<BillStatus | "All">("All");
  const [query, setQuery] = useState("");
  const [toDelete, setToDelete] = useState<Bill | null>(null);
  const [bulkDelete, setBulkDelete] = useState<{ ids: string[]; all: boolean } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const download = async (b: Bill) => {
    setBusy(b.id);
    try {
      const { downloadBillPdf } = await import("../_lib/billPdf");
      await downloadBillPdf(b, billSettings);
    } catch {
      flash("Could not create PDF");
    } finally {
      setBusy("");
    }
  };

  const q = query.toLowerCase();
  const list = bills.filter(
    (b) =>
      (tab === "All" || b.status === tab) &&
      (!q || b.id.toLowerCase().includes(q) || b.customer.name.toLowerCase().includes(q) || b.customer.phone.includes(q)),
  );
  const sel = useSelection(list.map((b) => b.id));
  const count = (s: BillStatus | "All") => (s === "All" ? bills.length : bills.filter((b) => b.status === s).length);

  return (
    <>
      <PageHeader
        title="Bills / Invoices"
        subtitle="Create bills for orders and download them as PDF."
        action={
          <div className="flex gap-3">
            <button className={btn.secondary} onClick={() => setSettingsOpen(true)}>⚙ Invoice Settings</button>
            <Link href="/dashboard/bills/editor" className={btn.primary}>+ Create Bill</Link>
          </div>
        }
      />

      <Card>
        <div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 pt-4">
          {(["All", ...BILL_STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setTab(s)}
              className={`-mb-px border-b-2 px-3 pb-3 text-sm font-semibold ${
                tab === s ? "border-blue-800 text-blue-800" : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {s} <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{count(s)}</span>
            </button>
          ))}
        </div>
        <div className="border-b border-slate-100 p-4">
          <input
            type="search"
            placeholder="Search by invoice #, customer or phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputCls} max-w-sm`}
          />
        </div>

        <BulkBar
          selected={sel.selected.length}
          total={list.length}
          noun="bills"
          filtered={list.length !== bills.length}
          onDeleteSelected={() => setBulkDelete({ ids: sel.selected, all: false })}
          onDeleteAll={() => setBulkDelete({ ids: list.map((b) => b.id), all: true })}
          onClear={sel.clear}
        />

        {list.length === 0 ? (
          <EmptyState icon="💵" text={bills.length ? "No bills match." : "No bills yet. Click “Create Bill” to make one."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-10 py-3 pl-5">
                    <SelectAllBox all={sel.allSelected} some={sel.someSelected} onChange={sel.toggleAll} />
                  </th>
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((b) => {
                  const { date, time } = splitDateTime(b.dateTime);
                  return (
                    <tr key={b.id} className={sel.isSelected(b.id) ? "bg-blue-50/60" : "hover:bg-slate-50"}>
                      <td className="py-3 pl-5">
                        <RowBox checked={sel.isSelected(b.id)} onChange={() => sel.toggle(b.id)} label={`Select bill ${b.id}`} />
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{b.id}</p>
                        {b.orderId && (
                          <Link href="/dashboard/orders" className="text-xs font-semibold text-blue-800 hover:underline">
                            Order {b.orderId}
                          </Link>
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{date}<br /><span className="text-xs">{time}</span></td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{b.customer.name}</p>
                        <p className="text-xs text-slate-500">{b.customer.phone}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{b.items.length}</td>
                      <td className="px-5 py-3 font-semibold text-slate-900">{rs(billTotals(b).total)}</td>
                      <td className="px-5 py-3">
                        <select
                          aria-label="Change status"
                          value={b.status}
                          onChange={(e) => {
                            saveBill({ ...b, status: e.target.value as BillStatus });
                            flash(`${b.id} marked ${e.target.value}`);
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                        >
                          {BILL_STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={b.payment} /></td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <button
                          onClick={() => download(b)}
                          disabled={busy === b.id}
                          className={`${btn.icon} text-green-700 disabled:opacity-50`}
                        >
                          {busy === b.id ? "..." : "⬇ PDF"}
                        </button>
                        <Link href={`/dashboard/bills/editor?id=${b.id}`} className={`${btn.icon} text-blue-800`}>Edit</Link>
                        <button
                          onClick={() => {
                            const id = nextBillId();
                            saveBill({ ...b, id, orderId: undefined, status: "Pending", payment: "Unpaid", advance: 0 });
                            flash(`Copied as ${id}`);
                          }}
                          className={`${btn.icon} text-slate-600`}
                        >
                          Copy
                        </button>
                        <button onClick={() => setToDelete(b)} className={`${btn.icon} text-red-600`}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {settingsOpen && <BillSettingsModal open onClose={() => setSettingsOpen(false)} />}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete bill?"
        message={<>Delete <b>{toDelete?.id}</b> for {toDelete?.customer.name}? This cannot be undone.</>}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteBill(toDelete.id);
          setToDelete(null);
          flash("Bill deleted");
        }}
      />

      <ConfirmDialog
        open={bulkDelete !== null}
        title={bulkDelete?.all ? "Delete all bills?" : "Delete selected bills?"}
        confirmLabel={`Delete ${bulkDelete?.ids.length ?? 0}`}
        message={
          <>
            {bulkDelete?.all ? (
              <>Delete <b>all {bulkDelete.ids.length}</b> bills{bulkDelete.ids.length !== bills.length ? " shown in this list" : ""}?</>
            ) : (
              <>Delete the <b>{bulkDelete?.ids.length}</b> selected bill(s)?</>
            )}{" "}
            Their orders are kept and can get a new bill with &ldquo;Generate Bill&rdquo;. This cannot be undone.
          </>
        }
        onCancel={() => setBulkDelete(null)}
        onConfirm={async () => {
          const b = bulkDelete;
          setBulkDelete(null);
          if (!b) return;
          sel.clear();
          if (await deleteBills(b.ids)) flash(`${b.ids.length} bill(s) deleted`);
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
