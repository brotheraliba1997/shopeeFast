"use client";

import { useState } from "react";
import type { Product } from "../data/catalog";
import { ProductGrid } from "./ProductSection";

const sorts = {
  featured: { label: "Featured", fn: () => 0 },
  "price-asc": { label: "Price: Low to High", fn: (a: Product, b: Product) => a.price - b.price },
  "price-desc": { label: "Price: High to Low", fn: (a: Product, b: Product) => b.price - a.price },
  "name-asc": { label: "Alphabetically: A–Z", fn: (a: Product, b: Product) => a.name.localeCompare(b.name) },
} as const;

type SortKey = keyof typeof sorts;

export default function SortableProducts({ products }: { products: Product[] }) {
  const [sort, setSort] = useState<SortKey>("featured");
  const sorted = [...products].sort(sorts[sort].fn);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{products.length} products</p>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-blue-800"
          >
            {Object.entries(sorts).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
      </div>
      <ProductGrid products={sorted} withSidebar />
    </>
  );
}
