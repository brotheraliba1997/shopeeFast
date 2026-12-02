import { notFound } from "next/navigation";
import HeroSlider from "../../components/HeroSlider";
import Newsletter from "../../components/Newsletter";
import CollectionCard from "../../components/CollectionCard";
import ProductSection, { SectionTitle } from "../../components/ProductSection";
import {
  ALL_PRODUCTS_SLUG,
  homeSections,
  productsBySlugs,
  productsInCollection,
  type Catalog,
} from "../../data/catalog";
import { clients } from "../../data/home";
import { getDict, isLang, localePath, localizeBanners, localizeCatalog, localizeContact } from "../../i18n";
import { getCatalog, getSiteContent } from "../../lib/server/data";

// Picked products first, then filled up to `n` with other products (newest first),
// so a section always shows a full row even if some picks were deleted.
const pick = (cat: Catalog, slugs: string[], n: number) => {
  const found = productsBySlugs(cat, slugs);
  const rest = cat.products.filter((p) => !found.includes(p));
  return [...found, ...rest].slice(0, n);
};

// Collection tile images come only from the collection itself (uploaded in the dashboard).
// Without them the tile shows the collection's icon — product images are never used here.
const collectionImages = (own?: string[]) => (own ?? []).slice(0, 2);

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDict(lang);
  const lp = (p: string) => localePath(lang, p);

  const [rawCatalog, site] = await Promise.all([getCatalog(), getSiteContent()]);
  const catalog = localizeCatalog(rawCatalog, lang);
  const banners = localizeBanners(site.banners, lang);
  const contact = localizeContact(site.contact, lang);
  const collections = catalog.collections.filter((c) => c.slug !== ALL_PRODUCTS_SLUG);

  // Sale strip text: the announcement split on "•" / "|" into separate phrases.
  const phrases = contact.announcement
    .split(/[•|]/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <>
      <HeroSlider slides={banners.filter((b) => b.active)} />

      {/* Scrolling sale strip */}
      {phrases.length > 0 && (
        <div className="mx-auto mt-4 max-w-7xl sm:px-4">
          <div className="overflow-hidden bg-brand-800 py-2.5 text-white sm:rounded-md">
            <div className="marquee flex w-max gap-6 whitespace-nowrap text-lg font-semibold uppercase tracking-wide sm:text-2xl">
              {Array.from({ length: 4 }).flatMap((_, i) =>
                phrases.map((p, j) => (
                  <span key={`${i}-${j}`} className="flex items-center gap-6">
                    {j === 0 && <span aria-hidden>🔥</span>}
                    {p}
                    <span aria-hidden className="text-brand-300">|</span>
                  </span>
                )),
              )}
            </div>
          </div>
        </div>
      )}

      {/* Category tiles */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-6">
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto sm:gap-4">
            {collections.map((c) => (
              <div key={c.slug} className="w-[30%] shrink-0 snap-start sm:w-[22%] lg:w-[15%]">
                <CollectionCard
                  href={lp(`/collections/${c.slug}`)}
                  name={c.name}
                  icon={c.icon}
                  images={collectionImages(c.images)}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <ProductSection
        lang={lang}
        title={t.popularProducts}
        products={pick(catalog, homeSections.popular, 8)}
        viewAllHref={lp(`/collections/${ALL_PRODUCTS_SLUG}`)}
      />
      <ProductSection
        lang={lang}
        title={t.newArrivals}
        products={pick(catalog, homeSections.newArrivals, 12)}
        viewAllHref={lp(`/collections/${ALL_PRODUCTS_SLUG}`)}
      />

      {/* One slider per collection */}
      {collections.map((c) => (
        <ProductSection
          key={c.slug}
          lang={lang}
          title={c.name}
          products={productsInCollection(catalog, c.slug).slice(0, 12)}
          viewAllHref={lp(`/collections/${c.slug}`)}
        />
      ))}

      {/* Reviews */}
      <section className="mt-8 bg-cream py-12">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-8 text-center text-xl font-semibold uppercase tracking-wide text-slate-900 sm:text-2xl">
            {t.whatClientsSay}
          </h2>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
            {t.reviews.map((r) => (
              <figure
                key={r.name}
                className="flex w-[85%] shrink-0 snap-start flex-col items-center rounded-md bg-white p-6 text-center shadow-sm sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]"
              >
                <p className="text-amber-400" aria-label={t.fiveStars}>★★★★★</p>
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-slate-500">{r.text}</blockquote>
                <figcaption className="mt-4 text-sm font-semibold text-slate-900">{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Clients */}
      <section id="clients" className="mx-auto max-w-7xl px-4 py-12">
        <SectionTitle title={t.ourClients} />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {clients.map((c) => (
            <div
              key={c}
              className="flex h-16 items-center justify-center rounded-md bg-slate-100 text-sm font-bold text-slate-400 transition hover:text-brand-700"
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
