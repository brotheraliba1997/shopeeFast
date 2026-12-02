"use client";

import { useState } from "react";
import { formatPrice, inStock, type Product } from "../data/catalog";
import { useLang } from "../i18n/LangProvider";
import { useCart } from "./cart/CartProvider";

export default function ProductActions({ product, whatsapp }: { product: Product; whatsapp: string }) {
  const { name, price } = product;
  const minQty = product.minQty ?? 1;
  const max = product.stock ?? Infinity;
  const available = inStock(product);
  const { add } = useCart();
  const { t } = useLang();
  const [qty, setQty] = useState(minQty);

  const setSafe = (n: number) => setQty(Math.min(max, Math.max(minQty, Number.isFinite(n) ? Math.floor(n) : minQty)));

  const addToCart = () =>
    add({ slug: product.slug, name, price, image: product.image, icon: product.icon, minQty, stock: product.stock }, qty);

  const question = encodeURIComponent(t.questionAbout(name));

  if (!available) {
    return (
      <div className="space-y-3">
        <p className="rounded-lg bg-slate-100 px-4 py-3 font-semibold text-slate-700">{t.outOfStock}</p>
        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t.whenBackInStock(name))}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm font-semibold text-green-700 hover:underline"
        >
          {t.askWhenAvailable}
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">{t.quantity}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300">
            <button aria-label={t.decreaseQty} onClick={() => setSafe(qty - 1)} className="px-4 py-2 text-lg font-bold text-black hover:bg-slate-100">
              −
            </button>
            <input
              type="number"
              min={minQty}
              max={Number.isFinite(max) ? max : undefined}
              value={qty}
              onChange={(e) => setSafe(Number(e.target.value))}
              className="w-20 border-x border-slate-300 bg-white py-2 text-center font-semibold text-black outline-none"
            />
            <button aria-label={t.increaseQty} onClick={() => setSafe(qty + 1)} className="px-4 py-2 text-lg font-bold text-black hover:bg-slate-100">
              +
            </button>
          </div>
          <p className="text-sm text-slate-600">
            {t.totalLabel} <span className="font-bold text-brand-800" dir="ltr">{formatPrice(price * qty)}</span>
          </p>
        </div>
        <div className="mt-2 space-y-0.5 text-xs">
          {minQty > 1 && <p className="text-orange-600">{t.minOrderQty(minQty)}</p>}
          {product.stock != null && (
            <p className={product.stock <= 10 ? "font-semibold text-red-600" : "text-green-700"}>
              {product.stock <= 10 ? t.onlyLeftInStock(product.stock) : t.inStockCount(product.stock)}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={addToCart} className="rounded-lg border-2 border-brand-800 py-3 font-semibold text-brand-800 hover:bg-brand-50">
          {t.addToCart}
        </button>
        <button onClick={addToCart} className="rounded-lg bg-orange-500 py-3 font-semibold text-white hover:bg-orange-600">
          {t.buyNow}
        </button>
      </div>
      <a
        href={`https://wa.me/${whatsapp}?text=${question}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-sm font-semibold text-green-700 hover:underline"
      >
        {t.haveQuestion}
      </a>
    </div>
  );
}
