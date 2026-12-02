"use client";

/* eslint-disable @next/next/no-img-element -- small cart thumbnails */

// Cart → checkout form → order placed.
// Placing the order saves it in the database (it appears in the dashboard with its bill
// and reduces stock); then the customer can send the order number on WhatsApp.

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "../../data/catalog";
import { useLang } from "../../i18n/LangProvider";
import { cloudinaryUrl } from "../../lib/images";
import { useCart } from "./CartProvider";

type Step = "cart" | "checkout" | "done";
type Customer = { customer: string; phone: string; city: string; address: string; notes: string };
type Placed = { id: string; total: number; lines: string[] };

const CUSTOMER_KEY = "sf_customer_v1";
const field =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-100";

export default function CartDrawer() {
  const { items, total, open, setOpen, setQty, remove, clear, whatsapp } = useCart();
  const { t, lp } = useLang();
  const [step, setStep] = useState<Step>("cart");
  const [form, setForm] = useState<Customer>({ customer: "", phone: "", city: "", address: "", notes: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [placed, setPlaced] = useState<Placed | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  const close = () => {
    setOpen(false);
    if (step === "done") setStep("cart");
  };

  const goCheckout = () => {
    // Remember the customer's details from last time (this browser only).
    try {
      const saved = localStorage.getItem(CUSTOMER_KEY);
      if (saved) setForm((f) => ({ ...f, ...(JSON.parse(saved) as Partial<Customer>), notes: "" }));
    } catch {}
    setError("");
    setStep("checkout");
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: items.map((i) => ({ productSlug: i.slug, qty: i.qty })) }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        total?: number;
        items?: { name: string; qty: number; price: number }[];
        error?: string;
      };
      if (!res.ok || !data.id) {
        setError(data.error || t.orderFailed);
        return;
      }
      try {
        const { notes: _notes, ...keep } = form;
        void _notes;
        localStorage.setItem(CUSTOMER_KEY, JSON.stringify(keep));
      } catch {}
      setPlaced({
        id: data.id,
        total: data.total ?? total,
        lines: (data.items ?? []).map((i, n) => `${n + 1}. ${i.name}\n   Qty: ${i.qty} × ${formatPrice(i.price)} = ${formatPrice(i.qty * i.price)}`),
      });
      clear();
      setStep("done");
    } catch {
      setError(t.networkError);
    } finally {
      setSending(false);
    }
  };

  const whatsappMessage = placed
    ? encodeURIComponent(
        `Assalam o Alaikum, I have placed order *${placed.id}*:\n\n${placed.lines.join("\n")}\n\nTotal: ${formatPrice(placed.total)}\n\n` +
          `Name: ${form.customer}\nPhone: ${form.phone}\nCity: ${form.city}${form.address ? `\nAddress: ${form.address}` : ""}`,
      )
    : "";

  const title = step === "checkout" ? t.checkout : step === "done" ? t.orderPlaced : t.yourCart(items.length);

  return (
    <>
      <div
        onClick={close}
        className={`fixed inset-0 z-[90] bg-slate-900/50 transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.shoppingCart}
        aria-hidden={!open}
        className={`fixed inset-y-0 end-0 z-[100] flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            {step === "checkout" && (
              <button onClick={() => setStep("cart")} aria-label={t.backToCart} className="text-lg text-slate-500 hover:text-slate-800">
                <span className="inline-block rtl:rotate-180">←</span>
              </button>
            )}
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          </div>
          <button onClick={close} aria-label={t.closeCart} className="text-2xl leading-none text-slate-400 hover:text-slate-700">
            ×
          </button>
        </div>

        {/* ---------- Done ---------- */}
        {step === "done" && placed && (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-5xl">✅</p>
            <p className="mt-4 text-lg font-bold text-slate-900">{t.thankYou}</p>
            <p className="mt-1 text-slate-600">
              {t.orderNumber} <b className="text-brand-800">{placed.id}</b>
            </p>
            <p className="text-slate-600">
              {t.total}: <b dir="ltr">{formatPrice(placed.total)}</b>
            </p>
            <p className="mt-4 text-sm text-slate-500">{t.sendOnWhatsAppHint}</p>
            <a
              href={`https://wa.me/${whatsapp}?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block w-full rounded-lg bg-green-600 py-3 font-semibold text-white hover:bg-green-700"
            >
              {t.sendOrderOnWhatsApp}
            </a>
            <button onClick={close} className="mt-3 text-sm font-semibold text-slate-500 hover:text-slate-800">
              {t.continueShopping}
            </button>
          </div>
        )}

        {/* ---------- Empty ---------- */}
        {step !== "done" && items.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-5xl">🛒</p>
            <p className="mt-4 font-semibold text-slate-800">{t.cartEmpty}</p>
            <button onClick={close} className="mt-4 rounded-full bg-brand-800 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-900">
              {t.continueShopping}
            </button>
          </div>
        )}

        {/* ---------- Cart ---------- */}
        {step === "cart" && items.length > 0 && (
          <>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
              {items.map((i) => (
                <li key={i.slug} className="flex gap-3 py-4">
                  <Link
                    href={lp(`/products/${i.slug}`)}
                    onClick={close}
                    className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50 text-2xl"
                  >
                    {i.image ? <img src={cloudinaryUrl(i.image, 160)} alt="" className="h-full w-full object-contain" /> : i.icon}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={lp(`/products/${i.slug}`)} onClick={close} className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-brand-800">
                      {i.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500"><span dir="ltr">{formatPrice(i.price)}</span> {t.each}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center overflow-hidden rounded-md border border-slate-300">
                        <button aria-label={t.decrease} onClick={() => setQty(i.slug, i.qty - 1)} className="px-2.5 py-1 font-bold text-black hover:bg-slate-100">−</button>
                        <input
                          type="number"
                          min={i.minQty}
                          max={i.stock}
                          value={i.qty}
                          onChange={(e) => setQty(i.slug, Number(e.target.value))}
                          className="w-14 border-x border-slate-300 bg-white py-1 text-center text-sm font-semibold text-black outline-none"
                        />
                        <button aria-label={t.increase} onClick={() => setQty(i.slug, i.qty + 1)} className="px-2.5 py-1 font-bold text-black hover:bg-slate-100">+</button>
                      </div>
                      <button onClick={() => remove(i.slug)} className="text-xs font-semibold text-red-600 hover:underline">
                        {t.remove}
                      </button>
                    </div>
                    {i.minQty > 1 && <p className="mt-1 text-[11px] text-orange-600">{t.minPcs(i.minQty)}</p>}
                    {i.stock != null && i.qty >= i.stock && <p className="mt-1 text-[11px] text-red-600">{t.onlyInStock(i.stock)}</p>}
                  </div>
                  <p className="shrink-0 text-sm font-bold text-slate-900" dir="ltr">{formatPrice(i.price * i.qty)}</p>
                </li>
              ))}
            </ul>

            <div className="space-y-3 border-t border-slate-100 px-5 py-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
              <div className="flex justify-between text-base">
                <span className="font-semibold text-slate-700">{t.total}</span>
                <span className="font-extrabold text-brand-800" dir="ltr">{formatPrice(total)}</span>
              </div>
              <button onClick={goCheckout} className="block w-full rounded-lg bg-orange-500 py-3 text-center font-semibold text-white hover:bg-orange-600">
                {t.placeOrder}
              </button>
              <button onClick={clear} className="w-full text-center text-xs font-semibold text-slate-500 hover:text-red-600">
                {t.clearCart}
              </button>
            </div>
          </>
        )}

        {/* ---------- Checkout form ---------- */}
        {step === "checkout" && items.length > 0 && (
          <form onSubmit={placeOrder} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              <p className="text-sm text-slate-600">
                {t.productsInCart(items.length)} <b className="text-brand-800" dir="ltr">{formatPrice(total)}</b>
              </p>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">{t.fullName}</span>
                <input required className={field} value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} autoComplete="name" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">{t.phoneWhatsApp}</span>
                <input
                  required
                  type="tel"
                  className={field}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="03XX-XXXXXXX"
                  autoComplete="tel"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">{t.city}</span>
                <input required className={field} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} autoComplete="address-level2" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">{t.deliveryAddress}</span>
                <textarea rows={2} className={field} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} autoComplete="street-address" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">{t.notes}</span>
                <textarea
                  rows={2}
                  className={field}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={t.notesPlaceholder}
                />
              </label>
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
            </div>
            <div className="border-t border-slate-100 px-5 py-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
              <button
                type="submit"
                disabled={sending}
                className="block w-full rounded-lg bg-orange-500 py-3 text-center font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                {sending ? t.placingOrder : t.confirmOrder(formatPrice(total))}
              </button>
              <p className="mt-2 text-center text-[11px] text-slate-500">{t.paymentNote}</p>
            </div>
          </form>
        )}
      </aside>
    </>
  );
}
