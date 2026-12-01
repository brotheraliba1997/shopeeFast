import CloudImage from "./CloudImage";
import Link from "next/link";
import { formatPrice, inStock, productImages, type Product } from "../data/catalog";
import AddToCartButton from "./cart/AddToCartButton";

// Compact product card: on hover the second image fades in and "Add to Cart" slides up.
// Touch screens (no hover) always show the button.
export default function ProductCard({ product }: { product: Product }) {
  const href = `/products/${product.slug}`;
  const [main, hover] = productImages(product);
  const sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px";

  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-slate-50">
        <Link href={href} aria-label={product.name} className="absolute inset-0 block">
          {main ? (
            <>
              <CloudImage
                src={main}
                alt={product.name}
                fill
                sizes={sizes}
                className={`object-contain p-2 transition duration-500 ${hover ? "group-hover:opacity-0" : "group-hover:scale-105"}`}
              />
              {hover && (
                <CloudImage
                  src={hover}
                  alt=""
                  fill
                  sizes={sizes}
                  className="object-contain p-2 opacity-0 transition duration-500 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <span className="flex h-full items-center justify-center text-5xl transition duration-500 group-hover:scale-110">
              {product.icon}
            </span>
          )}
        </Link>

        {!inStock(product) ? (
          <span className="pointer-events-none absolute right-2 top-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-white">
            Out of stock
          </span>
        ) : (
          product.stock != null &&
          product.stock <= 10 && (
            <span className="pointer-events-none absolute right-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              Only {product.stock} left
            </span>
          )
        )}

        {product.minQty && product.minQty > 1 && (
          <span className="pointer-events-none absolute left-2 top-2 rounded bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            Min {product.minQty}
          </span>
        )}

        <AddToCartButton
          product={product}
          className="absolute inset-x-2 bottom-2 translate-y-2 rounded-md bg-blue-800/95 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition duration-300 hover:bg-orange-500 disabled:cursor-not-allowed disabled:bg-slate-500/90 focus:translate-y-0 focus:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100"
        />
      </div>

      <div className="flex flex-1 flex-col px-2.5 py-2">
        <Link href={href} className="line-clamp-2 min-h-[2.5em] text-xs font-semibold leading-tight text-slate-800 hover:text-blue-800 sm:text-[13px]">
          {product.name}
        </Link>
        <p className="mt-1 text-sm font-bold text-blue-800">{formatPrice(product.price)}</p>
      </div>
    </div>
  );
}
