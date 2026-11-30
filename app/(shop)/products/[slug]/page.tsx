import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumb from "../../../components/Breadcrumb";
import ProductActions from "../../../components/ProductActions";
import ProductGallery from "../../../components/ProductGallery";
import ProductSection from "../../../components/ProductSection";
import {
  formatPrice,
  getCollection,
  getProduct,
  productDescription,
  productFeatures,
  productImages,
  productsInCollection,
} from "../../../data/catalog";
import { getCatalog, getSiteContent } from "../../../lib/server/data";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProduct(await getCatalog(), slug);
  return p ? { title: `${p.name} | ShopeeFast`, description: productDescription(p) } : {};
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const [catalog, { contact }] = await Promise.all([getCatalog(), getSiteContent()]);
  const product = getProduct(catalog, slug);
  if (!product) notFound();

  const collection = product.collections[0] ? getCollection(catalog, product.collections[0]) : undefined;
  const related = collection
    ? productsInCollection(catalog, collection.slug).filter((p) => p.slug !== product.slug).slice(0, 5)
    : [];

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-6">
        <Breadcrumb
          items={[
            ...(collection ? [{ label: collection.name, href: `/collections/${collection.slug}` }] : []),
            { label: product.name },
          ]}
        />
      </div>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 md:grid-cols-2">
        {/* Gallery */}
        <ProductGallery name={product.name} icon={product.icon} images={productImages(product)} />

        {/* Info */}
        <div>
          {collection && (
            <p className="text-sm font-semibold uppercase tracking-wide text-orange-500">{collection.name}</p>
          )}
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            {product.name}
            {product.minQty && (
              <span className="text-xl font-semibold text-slate-500"> (Min. {product.minQty} pcs)</span>
            )}
          </h1>
          <p className="mt-4 text-3xl font-bold text-blue-800">{formatPrice(product.price)}</p>
          <p className="mt-1 text-xs text-slate-500">Price per piece. Printing charges may vary by design.</p>

          <p className="mt-6 leading-relaxed text-slate-600">{productDescription(product)}</p>

          <div className="mt-6 border-t border-slate-100 pt-6">
            <ProductActions name={product.name} price={product.price} minQty={product.minQty} whatsapp={contact.whatsapp} />
          </div>

          <ul className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
            <li>🚚 Nationwide Delivery</li>
            <li>🖨️ Custom Logo Printing</li>
            <li>💰 Wholesale Rates</li>
            <li>📞 24/7 Support</li>
          </ul>
        </div>
      </section>

      {/* Details */}
      <section className="mx-auto max-w-7xl px-4 pb-6">
        <div className="rounded-2xl border border-slate-200 p-6 md:p-8">
          <h2 className="text-xl font-bold text-slate-900">Product Details</h2>
          <ul className="mt-4 grid gap-2 text-slate-600 sm:grid-cols-2">
            {productFeatures(product).map((f) => (
              <li key={f}>✔ {f}</li>
            ))}
          </ul>
          <h3 className="mt-8 font-bold text-slate-900">Shipping & Delivery</h3>
          <p className="mt-2 text-sm text-slate-600">
            We deliver all over Pakistan. Bulk and customized orders are usually dispatched after design
            approval. Contact us for exact delivery timelines for your order quantity.
          </p>
        </div>
      </section>

      {related.length > 0 && (
        <ProductSection
          title="You May Also Like"
          products={related}
          viewAllHref={`/collections/${collection!.slug}`}
        />
      )}
    </>
  );
}
