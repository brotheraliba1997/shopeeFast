import Link from "next/link";
import type { Product } from "../data/catalog";
import ProductCard from "./ProductCard";

export function SectionTitle({ title, viewAllHref }: { title: string; viewAllHref?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between border-b-2 border-slate-100 pb-3">
      <h2 className="relative text-2xl font-extrabold text-slate-900 after:absolute after:-bottom-[14px] after:left-0 after:h-[3px] after:w-16 after:bg-orange-500">
        {title}
      </h2>
      {viewAllHref && (
        <Link href={viewAllHref} className="text-sm font-semibold text-blue-800 hover:text-orange-500">
          View All →
        </Link>
      )}
    </div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.slug} product={p} />
      ))}
    </div>
  );
}

export default function ProductSection({
  title,
  products,
  viewAllHref,
}: {
  title: string;
  products: Product[];
  viewAllHref?: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <SectionTitle title={title} viewAllHref={viewAllHref} />
      <ProductGrid products={products} />
    </section>
  );
}
