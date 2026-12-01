"use client";

import { useCart } from "./CartProvider";

export default function CartButton() {
  const { count, setOpen } = useCart();
  return (
    <button onClick={() => setOpen(true)} className="relative hover:text-blue-800" aria-label={`Cart, ${count} items`}>
      🛒 Cart
      <span className="absolute -right-3 -top-2 rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">{count}</span>
    </button>
  );
}
