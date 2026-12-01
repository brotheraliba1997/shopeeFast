"use client";

// Shopping cart, kept in the visitor's browser (localStorage). Checkout sends the order
// on WhatsApp for now; it can later post to an orders API instead.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  slug: string;
  name: string;
  price: number;
  image?: string;
  icon: string;
  minQty: number;
  stock?: number; // not set = unlimited
  qty: number;
};

const clampQty = (i: Pick<CartItem, "minQty" | "stock">, qty: number) =>
  Math.min(i.stock ?? Infinity, Math.max(i.minQty, Math.floor(qty) || i.minQty));

type Cart = {
  items: CartItem[];
  count: number; // number of different products
  total: number;
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  whatsapp: string;
};

const KEY = "sf_cart_v1";
const CartContext = createContext<Cart | null>(null);

export function CartProvider({ children, whatsapp }: { children: React.ReactNode; whatsapp: string }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  // Load the saved cart after mount (browser storage isn't available during server render).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from browser storage
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, loaded]);

  const add = useCallback<Cart["add"]>((item, qty) => {
    setItems((list) => {
      const existing = list.find((i) => i.slug === item.slug);
      if (existing) {
        const next = clampQty(item, existing.qty + (qty ?? item.minQty));
        return list.map((i) => (i.slug === item.slug ? { ...i, ...item, qty: next } : i));
      }
      return [...list, { ...item, qty: clampQty(item, qty ?? item.minQty) }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setItems((list) =>
      list.map((i) => (i.slug === slug ? { ...i, qty: clampQty(i, qty) } : i)),
    );
  }, []);

  const remove = useCallback((slug: string) => setItems((list) => list.filter((i) => i.slug !== slug)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<Cart>(
    () => ({
      items,
      count: items.length,
      total: items.reduce((s, i) => s + i.price * i.qty, 0),
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
      whatsapp,
    }),
    [items, open, add, setQty, remove, clear, whatsapp],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
