"use client";

import { rs, splitDateTime } from "./billFormat";
import { billTotals, type Bill, type BillSettings } from "./store";
import { StatusBadge } from "./ui";

// HTML look-alike of the PDF, used as a live preview while editing.
export default function InvoicePreview({ bill, settings: s }: { bill: Bill; settings: BillSettings }) {
  const { date, time } = splitDateTime(bill.dateTime);
  const t = billTotals(bill);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-[13px] text-slate-900 shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b-4 border-orange-500 bg-blue-800 px-6 py-5 text-white">
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold">{s.companyName || "Company"}</p>
          <p className="text-xs text-blue-100">{s.tagline}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold tracking-wide">INVOICE</p>
          <p className="text-xs text-blue-100">{bill.id}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-4 px-6 pt-4 text-xs text-slate-500">
        <div className="space-y-0.5">
          {s.address && <p>{s.address}</p>}
          {s.phone && <p>Phone: {s.phone}</p>}
          {s.email && <p>Email: {s.email}</p>}
        </div>
        <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1">
          {bill.orderId && (
            <>
              <dt>Order No:</dt><dd className="text-right font-semibold text-slate-900">{bill.orderId}</dd>
            </>
          )}
          <dt>Date:</dt><dd className="text-right font-semibold text-slate-900">{date}</dd>
          <dt>Time:</dt><dd className="text-right font-semibold text-slate-900">{time}</dd>
          <dt>Status:</dt><dd className="text-right"><StatusBadge status={bill.status} /></dd>
          <dt>Payment:</dt><dd className="text-right font-semibold text-slate-900">{bill.payment}</dd>
        </dl>
      </div>

      <div className="mx-6 mt-4 rounded-lg bg-slate-100 px-4 py-3">
        <p className="text-[10px] font-bold uppercase text-slate-500">Bill To</p>
        <p className="font-bold">{bill.customer.name || "—"}</p>
        <p className="text-xs text-slate-500">{[bill.customer.phone, bill.customer.address].filter(Boolean).join("  |  ") || "—"}</p>
      </div>

      <div className="overflow-x-auto px-6 pt-4">
        <table className="w-full min-w-[420px] text-left">
          <thead className="bg-slate-900 text-xs text-white">
            <tr>
              <th className="px-2 py-2 text-center">#</th>
              <th className="px-2 py-2">Item</th>
              <th className="px-2 py-2 text-center">Qty</th>
              <th className="px-2 py-2 text-right">Unit Price</th>
              <th className="px-2 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.length === 0 && (
              <tr><td colSpan={5} className="px-2 py-4 text-center text-slate-400">No items yet</td></tr>
            )}
            {bill.items.map((it, i) => (
              <tr key={it.id} className="border-b border-slate-100 even:bg-slate-50">
                <td className="px-2 py-2 text-center">{i + 1}</td>
                <td className="px-2 py-2">{it.description || "—"}</td>
                <td className="px-2 py-2 text-center">{it.qty}</td>
                <td className="px-2 py-2 text-right">{rs(it.price)}</td>
                <td className="px-2 py-2 text-right font-semibold">{rs(it.qty * it.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col-reverse gap-4 px-6 py-4 sm:flex-row sm:justify-between">
        <div className="max-w-xs space-y-3 text-xs">
          {bill.notes && (
            <div><p className="font-bold">Notes</p><p className="whitespace-pre-line text-slate-500">{bill.notes}</p></div>
          )}
          {s.terms && (
            <div><p className="font-bold">Terms &amp; Conditions</p><p className="text-slate-500">{s.terms}</p></div>
          )}
        </div>
        <dl className="w-full space-y-1 sm:w-56">
          <Row k="Subtotal" v={rs(t.subtotal)} />
          {bill.discount > 0 && <Row k="Discount" v={"- " + rs(bill.discount)} />}
          {bill.taxPercent > 0 && <Row k={`Tax (${bill.taxPercent}%)`} v={rs(t.tax)} />}
          {bill.delivery > 0 && <Row k="Delivery" v={rs(bill.delivery)} />}
          <Row k="TOTAL" v={rs(t.total)} strong />
          {bill.advance > 0 && (
            <>
              <Row k="Advance Paid" v={"- " + rs(bill.advance)} />
              <Row k="BALANCE DUE" v={rs(t.balance)} strong />
            </>
          )}
        </dl>
      </div>

      {s.footer && <p className="border-t border-slate-100 py-3 text-center text-sm font-bold text-blue-800">{s.footer}</p>}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between px-2 py-1 ${strong ? "rounded bg-blue-800 font-bold text-white" : ""}`}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
