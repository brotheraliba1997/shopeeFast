"use client";

import { useState } from "react";
import { formatPrice, inStock, type Product } from "../data/catalog";
import { useCart } from "./cart/CartProvider";

export default function ProductActions({ product, whatsapp }: { product: Product; whatsapp: string }) {
  const { name, price } = product;
  const minQty = product.minQty ?? 1;
  const max = product.stock ?? Infinity;
  const available = inStock(product);
  const { add } = useCart();
  const [qty, setQty] = useState(minQty);

  const setSafe = (n: number) => setQty(Math.min(max, Math.max(minQty, Number.isFinite(n) ? Math.floor(n) : minQty)));

  const addToCart = () =>
    add({ slug: product.slug, name, price, image: product.image, icon: product.icon, minQty, stock: product.stock }, qty);

  const question = encodeURIComponent(`Assalam o Alaikum, I have a question about: ${name}`);

  if (!available) {
    return (
      <div className="space-y-3">
        <p className="rounded-lg bg-slate-100 px-4 py-3 font-semibold text-slate-700">Out of stock</p>
        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Assalam o Alaikum, when will "${name}" be back in stock?`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm font-semibold text-green-700 hover:underline"
        >
          💬 Ask on WhatsApp when it&apos;s available
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Quantity</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300">
            <button aria-label="Decrease quantity" onClick={() => setSafe(qty - 1)} className="px-4 py-2 text-lg font-bold text-black hover:bg-slate-100">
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
            <button aria-label="Increase quantity" onClick={() => setSafe(qty + 1)} className="px-4 py-2 text-lg font-bold text-black hover:bg-slate-100">
              +
            </button>
          </div>
          <p className="text-sm text-slate-600">
            Total: <span className="font-bold text-blue-800">{formatPrice(price * qty)}</span>
          </p>
        </div>
        <div className="mt-2 space-y-0.5 text-xs">
          {minQty > 1 && <p className="text-orange-600">Minimum order quantity: {minQty} pieces</p>}
          {product.stock != null && (
            <p className={product.stock <= 10 ? "font-semibold text-red-600" : "text-green-700"}>
              {product.stock <= 10 ? `Only ${product.stock} left in stock` : `In stock (${product.stock} available)`}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={addToCart} className="rounded-lg border-2 border-blue-800 py-3 font-semibold text-blue-800 hover:bg-blue-50">
          🛒 Add to Cart
        </button>
        <button onClick={addToCart} className="rounded-lg bg-orange-500 py-3 font-semibold text-white hover:bg-orange-600">
          Buy Now
        </button>
      </div>
      <a
        href={`https://wa.me/${whatsapp}?text=${question}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-sm font-semibold text-green-700 hover:underline"
      >
        💬 Have a question? Ask on WhatsApp
      </a>
    </div>
  );
}
