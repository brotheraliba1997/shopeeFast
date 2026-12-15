"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { DashboardStoreProvider, useStore } from "./store";

const nav = [
  { href: "/dashboard", label: "Overview", icon: "📊" },
  { href: "/dashboard/banners", label: "Banners", icon: "🖼️" },
  { href: "/dashboard/products", label: "Products", icon: "📦" },
  { href: "/dashboard/collections", label: "Collections", icon: "🗂️" },
  { href: "/dashboard/orders", label: "Orders", icon: "🧾" },
  { href: "/dashboard/bills", label: "Bills / Invoices", icon: "💵" },
  { href: "/dashboard/contact", label: "Contact", icon: "📞" },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const toLogin = useCallback(() => router.replace(`/login?next=${encodeURIComponent(pathname)}`), [router, pathname]);

  return (
    <DashboardStoreProvider onUnauthorized={toLogin}>
      <ShellLayout>{children}</ShellLayout>
    </DashboardStoreProvider>
  );
}

function ShellLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user: session, orders } = useStore();
  const pendingOrders = orders.filter((o) => o.status === "Pending").length;
  const [menuOpen, setMenuOpen] = useState(false);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  };

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <>
      <div className="flex min-h-screen flex-1 bg-slate-50">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-slate-950 text-slate-300 transition-transform lg:static lg:translate-x-0 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center px-6">
            <Link href="/dashboard" className="text-xl font-extrabold text-white">
              KTM <span className="text-orange-500">Traders</span>
              <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-slate-400">ADMIN</span>
            </Link>
          </div>
          <nav className="mt-4 space-y-1 px-3">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                  isActive(n.href) ? "bg-blue-800 text-white" : "hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span>{n.icon}</span> {n.label}
                {n.href === "/dashboard/orders" && pendingOrders > 0 && (
                  <span className="ml-auto rounded-full bg-orange-500 px-2 py-0.5 text-[11px] font-bold text-white" title="Pending orders">
                    {pendingOrders}
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <div className="absolute bottom-0 w-full border-t border-slate-800 p-3">
            <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-slate-800 hover:text-white">
              🏬 View Store
            </Link>
          </div>
        </aside>
        {menuOpen && (
          <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)} />
        )}

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
            <button className="text-2xl text-slate-700 lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              ☰
            </button>
            <p className="hidden text-sm text-slate-500 lg:block">
              Welcome back, <b className="text-slate-900">{session.name}</b>
            </p>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-800 text-sm font-bold text-white">
                {session.name[0]}
              </span>
              <span className="hidden text-sm text-slate-700 sm:block">{session.email}</span>
              <button
                onClick={logout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Logout
              </button>
            </div>
          </header>
          <main className="flex-1 p-4 lg:p-8">{children}</main>
        </div>
      </div>
    </>
  );
}
