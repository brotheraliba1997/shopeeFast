"use client";

import { inStock, type Product } from "../../data/catalog";
import { useLang } from "../../i18n/LangProvider";
import { useCart } from "./CartProvider";

export default function AddToCartButton({ product, className = "" }: { product: Product; className?: string }) {
  const { add } = useCart();
  const { t } = useLang();
  const available = inStock(product);
  return (
    <button
      type="button"
      disabled={!available}
      onClick={(e) => {
        e.preventDefault(); // the button sits on top of the product link
        add({
          slug: product.slug,
          name: product.name,
          price: product.price,
          image: product.image,
          icon: product.icon,
          minQty: product.minQty ?? 1,
          stock: product.stock,
        });
      }}
      className={className}
    >
      {available ? t.addToCart : t.outOfStock}
    </button>
  );
}
