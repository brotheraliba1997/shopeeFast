"use client";

import { useState } from "react";
import { formatPrice } from "../data/catalog";

export default function ProductActions({
  name,
  price,
  minQty = 1,
  whatsapp,
}: {
  name: string;
  price: number;
  minQty?: number;
  whatsapp: string;
}) {
  const [qty, setQty] = useState(minQty);
  const [note, setNote] = useState("");

  const setSafe = (n: number) => setQty(Math.max(minQty, Number.isFinite(n) ? Math.floor(n) : minQty));

  const whatsappText = encodeURIComponent(
    `Assalam o Alaikum, I want to order:\n${name}\nQuantity: ${qty}\nPrice: ${formatPrice(price)} each\nTotal: ${formatPrice(price * qty)}`,
  );

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Quantity</p>
        <div className="flex items-center gap-4">
          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300">
            <button
              aria-label="Decrease quantity"
              onClick={() => setSafe(qty - 1)}
              className="px-4 py-2 text-lg font-bold text-black hover:bg-slate-100"
            >
              −
            </button>
            <input
              type="number"
              min={minQty}
              value={qty}
              onChange={(e) => setSafe(Number(e.target.value))}
              className="w-20 border-x border-slate-300 bg-white py-2 text-center font-semibold text-black outline-none"
            />
            <button
              aria-label="Increase quantity"
              onClick={() => setSafe(qty + 1)}
              className="px-4 py-2 text-lg font-bold text-black hover:bg-slate-100"
            >
              +
            </button>
          </div>
          <p className="text-sm text-slate-600">
            Total: <span className="font-bold text-blue-800">{formatPrice(price * qty)}</span>
          </p>
        </div>
        {minQty > 1 && (
          <p className="mt-2 text-xs text-orange-600">Minimum order quantity: {minQty} pieces</p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => setNote("Online cart is coming soon — please order on WhatsApp for now.")}
          className="rounded-lg border-2 border-blue-800 py-3 font-semibold text-blue-800 hover:bg-blue-50"
        >
          Add to Cart
        </button>
        <a
          href={`https://wa.me/${whatsapp}?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-green-600 py-3 text-center font-semibold text-white hover:bg-green-700"
        >
          Order on WhatsApp
        </a>
      </div>
      {note && <p className="text-sm text-slate-600">{note}</p>}
    </div>
  );
}
