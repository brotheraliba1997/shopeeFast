import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumb from "../../../../components/Breadcrumb";
import ProductActions from "../../../../components/ProductActions";
import ProductGallery from "../../../../components/ProductGallery";
import ProductSection from "../../../../components/ProductSection";
import {
  discountPercent,
  formatPrice,
  getCollection,
  getProduct,
  productImages,
  productsInCollection,
  type Product,
} from "../../../../data/catalog";
import { getDict, isLang, localePath, localizeCatalog, type Lang } from "../../../../i18n";
import { getCatalog, getSiteContent } from "../../../../lib/server/data";

// Description / feature list, with generic text (in the page language) when none was entered.
const description = (p: Product, lang: Lang) => p.description ?? getDict(lang).defaultDescription(p.name);
const features = (p: Product, lang: Lang) => (p.features?.length ? p.features : getDict(lang).defaultFeatures(p.minQty));

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/products/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const p = getProduct(localizeCatalog(await getCatalog(), lang), slug);
  return p ? { title: `${p.name} | ShopeeFast`, description: description(p, lang) } : {};
}

export default async function ProductPage({ params }: PageProps<"/[lang]/products/[slug]">) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const t = getDict(lang);
  const lp = (p: string) => localePath(lang, p);

  const [rawCatalog, { contact }] = await Promise.all([getCatalog(), getSiteContent()]);
  const catalog = localizeCatalog(rawCatalog, lang);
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
            ...(collection ? [{ label: collection.name, href: lp(`/collections/${collection.slug}`) }] : []),
            { label: product.name },
          ]}
        />
      </div>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 md:grid-cols-2">
        {/* Gallery */}
        <ProductGallery name={product.name} icon={product.icon} images={productImages(product)} videos={product.videos} />

        {/* Info */}
        <div>
          {collection && (
            <p className="text-sm font-semibold uppercase tracking-wide text-orange-500">{collection.name}</p>
          )}
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            {product.name}
            {product.minQty && <span className="text-xl font-semibold text-slate-500"> {t.minPcs(product.minQty)}</span>}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-3xl font-bold text-brand-800" dir="ltr">{formatPrice(product.price)}</p>
            {discountPercent(product) > 0 && (
              <>
                <p className="text-lg text-slate-400 line-through" dir="ltr">{formatPrice(product.comparePrice!)}</p>
                <span dir="ltr" className="rounded-full bg-red-600 px-2.5 py-0.5 text-sm font-bold text-white">-{discountPercent(product)}%</span>
              </>
            )}
          </div>
          {discountPercent(product) > 0 && (
            <p className="mt-1 text-sm font-semibold text-green-700">
              {t.youSave(formatPrice(product.comparePrice! - product.price), discountPercent(product))}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">{t.pricePerPiece}</p>

          <p className="mt-6 leading-relaxed text-slate-600">{description(product, lang)}</p>

          <div className="mt-6 border-t border-slate-100 pt-6">
            <ProductActions product={product} whatsapp={contact.whatsapp} />
          </div>

          <ul className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
            {t.perks.map((perk) => (
              <li key={perk}>{perk}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Details */}
      <section className="mx-auto max-w-7xl px-4 pb-6">
        <div className="rounded-2xl border border-slate-200 p-6 md:p-8">
          <h2 className="text-xl font-bold text-slate-900">{t.productDetails}</h2>
          <ul className="mt-4 grid gap-2 text-slate-600 sm:grid-cols-2">
            {features(product, lang).map((f) => (
              <li key={f}>✔ {f}</li>
            ))}
          </ul>
          <h3 className="mt-8 font-bold text-slate-900">{t.shippingTitle}</h3>
          <p className="mt-2 text-sm text-slate-600">{t.shippingText}</p>
        </div>
      </section>

      {related.length > 0 && (
        <ProductSection
          lang={lang}
          title={t.youMayAlsoLike}
          products={related}
          viewAllHref={lp(`/collections/${collection!.slug}`)}
        />
      )}
    </>
  );
}
