import CloudImage from "./CloudImage";
import Link from "next/link";
import { discountPercent, formatPrice, inStock, productImages, type Product } from "../data/catalog";
import { getDict, localePath, type Lang } from "../i18n";
import AddToCartButton from "./cart/AddToCartButton";

// Product card: soft grey frame, white image area, centred name and price.
// On hover the second image fades in and "Add to Cart" slides up (always shown on touch screens).
// `product` is already in the page language (see localizeCatalog).
export default function ProductCard({ product, lang }: { product: Product; lang: Lang }) {
  const t = getDict(lang);
  const href = localePath(lang, `/products/${product.slug}`);
  const [main, hover] = productImages(product);
  const sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 260px";
  const available = inStock(product);
  const off = discountPercent(product);

  return (
    <div className="group flex h-full flex-col rounded-lg bg-slate-100/80 p-2 transition hover:bg-brand-50 hover:shadow-md">
      <div className="relative aspect-square overflow-hidden rounded-md bg-white">
        <Link href={href} aria-label={product.name} className="absolute inset-0 block">
          {main ? (
            <>
              <CloudImage
                src={main}
                alt={product.name}
                fill
                sizes={sizes}
                className={`object-contain p-3 transition duration-500 ${hover ? "group-hover:opacity-0" : "group-hover:scale-105"}`}
              />
              {hover && (
                <CloudImage
                  src={hover}
                  alt=""
                  fill
                  sizes={sizes}
                  className="object-contain p-3 opacity-0 transition duration-500 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <span className="flex h-full items-center justify-center text-5xl transition duration-500 group-hover:scale-110">
              {product.icon}
            </span>
          )}
        </Link>

        <div className="pointer-events-none absolute start-2 top-2 flex flex-col items-start gap-1">
          {off > 0 && (
            <span dir="ltr" aria-label={t.discountOff(off)} className="rounded-full bg-brand-700 px-2 py-0.5 text-[10px] font-bold text-white">
              -{off}%
            </span>
          )}
          {!available ? (
            <span className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 shadow-sm">{t.soldOut}</span>
          ) : (
            product.stock != null &&
            product.stock <= 10 && (
              <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">{t.onlyLeft(product.stock)}</span>
            )
          )}
        </div>

        {product.videos?.length ? (
          <span
            className="pointer-events-none absolute end-2 top-2 flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white"
            title={t.video}
          >
            <span aria-hidden>▶</span>
            {t.video}
          </span>
        ) : null}

        <AddToCartButton
          product={product}
          className="absolute inset-x-2 bottom-2 translate-y-2 rounded-md bg-brand-800/95 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition duration-300 hover:bg-brand-900 disabled:cursor-not-allowed disabled:bg-slate-500/90 focus:translate-y-0 focus:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100"
        />
      </div>

      <div className="flex flex-1 flex-col items-center px-1 pb-1 pt-2.5 text-center">
        <Link href={href} className="line-clamp-2 min-h-[2.5em] text-xs leading-tight text-slate-700 hover:text-brand-800 sm:text-[13px]">
          {product.name}
        </Link>
        <p className="mt-1 flex flex-wrap items-baseline justify-center gap-x-1.5 text-sm font-semibold text-brand-700" dir="ltr">
          {off > 0 && <span className="text-xs font-normal text-slate-400 line-through">{formatPrice(product.comparePrice!)}</span>}
          {formatPrice(product.price)}
        </p>
      </div>
    </div>
  );
}
