import Link from "next/link";
import HeroSlider from "../components/HeroSlider";
import Newsletter from "../components/Newsletter";
import CollectionCard from "../components/CollectionCard";
import ProductSection, { ProductGrid, SectionTitle } from "../components/ProductSection";
import {
  ALL_PRODUCTS_SLUG,
  homeSections,
  productsBySlugs,
  productsInCollection,
  type Catalog,
} from "../data/catalog";
import { clients, reviews, trending } from "../data/home";
import { getCatalog, getSiteContent } from "../lib/server/data";

// Picked products first, then filled up to `n` with other products (newest first),
// so a section always shows full rows even if some picks were deleted.
const pick = (cat: Catalog, slugs: string[], n: number) => {
  const found = productsBySlugs(cat, slugs);
  const rest = cat.products.filter((p) => !found.includes(p));
  return [...found, ...rest].slice(0, n);
};

// Collection tile images come only from the collection itself (uploaded in the dashboard).
// Without them the tile shows the collection's icon — product images are never used here.
const collectionImages = (own?: string[]) => (own ?? []).slice(0, 2);

export default async function Home() {
  const [catalog, { banners, contact }] = await Promise.all([getCatalog(), getSiteContent()]);
  const { collections } = catalog;

  return (
    <>
      <HeroSlider slides={banners.filter((b) => b.active)} />

      {/* Trust strip */}
      <div className="border-b border-slate-100 bg-blue-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 text-center text-sm font-semibold text-blue-900 md:grid-cols-4">
          <p>🖨️ Custom Printing</p>
          <p>📦 Bulk Orders</p>
          <p>💰 Wholesale Rates</p>
          <p>🚚 Nationwide Delivery</p>
        </div>
      </div>

      {/* Trending */}
      <section className="mx-auto max-w-7xl px-4 pt-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-slate-900">🔥 Trending Now:</span>
          {trending.map((t) => (
            <Link
              key={t.label}
              href={t.href}
              className="rounded-full border border-slate-300 px-4 py-1.5 text-sm hover:border-blue-800 hover:bg-blue-800 hover:text-white"
            >
              {t.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Popular products */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <SectionTitle title="Popular Products" viewAllHref={`/collections/${ALL_PRODUCTS_SLUG}`} />
        <ProductGrid products={pick(catalog, homeSections.popular, 6)} />
      </section>

      {/* Collections */}
      <section className="bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4">
          <SectionTitle title="Explore Our Collections" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {collections
              .filter((c) => c.slug !== "custom-corporate-keychains")
              .map((c) => (
                <CollectionCard
                  key={c.slug}
                  slug={c.slug}
                  name={c.name}
                  icon={c.icon}
                  images={collectionImages(c.images)}
                />
              ))}
          </div>
        </div>
      </section>

      <ProductSection
        title="New Arrivals"
        products={pick(catalog, homeSections.newArrivals, 12)}
        viewAllHref={`/collections/${ALL_PRODUCTS_SLUG}`}
      />
      <ProductSection
        title="Keychains"
        products={productsInCollection(catalog, "custom-corporate-keychains")}
        viewAllHref="/collections/custom-corporate-keychains"
      />

      {/* Machines banner + section */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 p-8 text-white md:flex-row">
          <div>
            <h2 className="text-2xl font-extrabold">Start Your Own Printing Business</h2>
            <p className="mt-1">Heat press, sublimation & UV machines — available on demand.</p>
          </div>
          <a
            href={`https://wa.me/${contact.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white px-6 py-3 font-semibold text-orange-600 hover:bg-blue-900 hover:text-white"
          >
            WhatsApp Us
          </a>
        </div>
      </section>
      <ProductSection
        title="Machines for Start Own Business"
        products={productsInCollection(catalog, "printing-machinery-material")}
        viewAllHref="/collections/printing-machinery-material"
      />

      {/* Reviews */}
      <section className="bg-blue-50 py-12">
        <div className="mx-auto max-w-7xl px-4">
          <SectionTitle title="What Our Customers Say" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {reviews.map((r) => (
              <div key={r.name} className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-amber-400">★★★★★</p>
                <p className="mt-3 text-sm italic text-slate-600">&ldquo;{r.text}&rdquo;</p>
                <p className="mt-4 font-bold text-slate-900">{r.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clients */}
      <section id="clients" className="mx-auto max-w-7xl px-4 py-12">
        <SectionTitle title="Our Clients" />
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {clients.map((c) => (
            <div
              key={c}
              className="flex h-20 items-center justify-center rounded-lg border border-slate-200 text-sm font-bold text-slate-400 transition hover:text-blue-800"
            >
              {c}
            </div>
          ))}
        </div>
      </section>

      <Newsletter />
    </>
  );
}
