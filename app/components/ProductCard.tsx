import Image from "next/image";
import Link from "next/link";
import { formatPrice, type Product } from "../data/catalog";

export default function ProductCard({ product }: { product: Product }) {
  const href = `/products/${product.slug}`;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-xl">
      <Link href={href} className="relative block aspect-square bg-gradient-to-br from-slate-50 to-blue-50">
        {product.image ? (
          <Image src={product.image} alt={product.name} fill className="object-contain p-4" />
        ) : (
          <div className="flex h-full items-center justify-center text-7xl transition group-hover:scale-110">
            {product.icon}
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={href} className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-blue-800">
          {product.name}
          {product.minQty && (
            <span className="font-normal text-slate-500"> (Min. {product.minQty} pcs)</span>
          )}
        </Link>
        <p className="mb-3 mt-2 text-lg font-bold text-blue-800">{formatPrice(product.price)}</p>
        <Link
          href={href}
          className="mt-auto rounded-lg bg-blue-800 py-2 text-center text-sm font-semibold text-white transition hover:bg-orange-500"
        >
          View Product
        </Link>
      </div>
    </div>
  );
}
