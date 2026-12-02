"use client";

import { useLang } from "../../i18n/LangProvider";
import { CartIcon } from "../icons";
import { useCart } from "./CartProvider";

export default function CartButton() {
  const { count, setOpen } = useCart();
  const { t } = useLang();
  return (
    <button
      onClick={() => setOpen(true)}
      className="relative p-1.5 text-slate-700 hover:text-brand-700"
      aria-label={t.cartLabel(count)}
    >
      <CartIcon className="h-6 w-6" />
      <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
        {count}
      </span>
    </button>
  );
}
