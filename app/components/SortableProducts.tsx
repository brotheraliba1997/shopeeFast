"use client";

import { useState } from "react";
import type { Product } from "../data/catalog";
import { useLang } from "../i18n/LangProvider";
import { ProductGrid } from "./ProductSection";

const sorts = {
  featured: () => 0,
  "price-asc": (a: Product, b: Product) => a.price - b.price,
  "price-desc": (a: Product, b: Product) => b.price - a.price,
  "name-asc": (a: Product, b: Product) => a.name.localeCompare(b.name),
} as const;

type SortKey = keyof typeof sorts;

export default function SortableProducts({ products }: { products: Product[] }) {
  const { lang, t } = useLang();
  const [sort, setSort] = useState<SortKey>("featured");
  const sorted = [...products].sort(sorts[sort]);
  const labels: Record<SortKey, string> = {
    featured: t.sortFeatured,
    "price-asc": t.sortPriceAsc,
    "price-desc": t.sortPriceDesc,
    "name-asc": t.sortNameAsc,
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{t.productCount(products.length)}</p>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          {t.sortBy}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-brand-800"
          >
            {(Object.keys(sorts) as SortKey[]).map((k) => (
              <option key={k} value={k}>{labels[k]}</option>
            ))}
          </select>
        </label>
      </div>
      <ProductGrid products={sorted} lang={lang} withSidebar />
    </>
  );
}
