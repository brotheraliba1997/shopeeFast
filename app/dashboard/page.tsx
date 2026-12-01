"use client";

import Link from "next/link";
import { formatPrice } from "../data/catalog";
import { orderTotal, useStore } from "./_lib/store";
import { Card, PageHeader, StatusBadge } from "./_lib/ui";

export default function DashboardOverview() {
  const { products, collections, orders } = useStore();

  const active = orders.filter((o) => o.status !== "Cancelled");
  const revenue = active.reduce((sum, o) => sum + orderTotal(o), 0);
  const pending = orders.filter((o) => o.status === "Pending").length;

  const stats = [
    { label: "Total Revenue", value: formatPrice(revenue), icon: "💰", tone: "bg-green-50 text-green-700" },
    { label: "Orders", value: orders.length, sub: `${pending} pending`, icon: "🧾", tone: "bg-blue-50 text-blue-700" },
    { label: "Products", value: products.length, icon: "📦", tone: "bg-orange-50 text-orange-700" },
    { label: "Collections", value: collections.length, icon: "🗂️", tone: "bg-violet-50 text-violet-700" },
  ];

  const perCollection = collections.map((c) => ({
    ...c,
    count: products.filter((p) => p.collections.includes(c.slug)).length,
  }));
  const maxCount = Math.max(1, ...perCollection.map((c) => c.count));

  return (
    <>
      <PageHeader title="Overview" subtitle="A quick look at your store." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">{s.label}</p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">{s.value}</p>
                {s.sub && <p className="mt-1 text-xs text-amber-600">{s.sub}</p>}
              </div>
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${s.tone}`}>{s.icon}</span>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* Recent orders */}
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-900">Recent Orders</h2>
            <Link href="/dashboard/orders" className="text-sm font-semibold text-blue-800 hover:underline">View all →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{o.id}</td>
                    <td className="px-5 py-3 text-slate-600">{o.customer}</td>
                    <td className="px-5 py-3 text-slate-900">{formatPrice(orderTotal(o))}</td>
                    <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Products per collection */}
        <Card className="p-5">
          <h2 className="font-bold text-slate-900">Products per Collection</h2>
          <ul className="mt-4 space-y-3">
            {perCollection.map((c) => (
              <li key={c.slug}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700">{c.icon} {c.name}</span>
                  <span className="font-semibold text-slate-900">{c.count}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-blue-700" style={{ width: `${(c.count / maxCount) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Stock */}
      {(() => {
        const tracked = products.filter((p) => p.stock != null);
        const low = tracked
          .filter((p) => (p.stock ?? 0) <= Math.max(5, p.minQty ?? 0))
          .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));
        return (
          <Card className="mt-6">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold text-slate-900">Low Stock</h2>
              <Link href="/dashboard/products" className="text-sm font-semibold text-blue-800 hover:underline">Manage stock →</Link>
            </div>
            {tracked.length === 0 ? (
              <p className="px-5 py-4 text-sm text-slate-500">
                No product has a stock number yet. Add one in <b>Products → Edit → Stock</b> to start tracking.
              </p>
            ) : low.length === 0 ? (
              <p className="px-5 py-4 text-sm text-green-700">✓ All tracked products have enough stock.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {low.map((p) => (
                  <li key={p.slug} className="flex items-center justify-between px-5 py-2.5 text-sm">
                    <span className="text-slate-800">{p.name}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.stock === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                      {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })()}

      {/* Quick actions */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { href: "/dashboard/products?new=1", label: "Add Product", icon: "➕" },
          { href: "/dashboard/collections?new=1", label: "Add Collection", icon: "🗂️" },
          { href: "/dashboard/orders?new=1", label: "Create Order", icon: "🧾" },
        ].map((q) => (
          <Link
            key={q.label}
            href={q.href}
            className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm font-semibold text-slate-700 hover:border-blue-700 hover:text-blue-800"
          >
            <span className="text-xl">{q.icon}</span> {q.label}
          </Link>
        ))}
      </div>
    </>
  );
}
