import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumb from "../../../components/Breadcrumb";
import SortableProducts from "../../../components/SortableProducts";
import { ALL_PRODUCTS_SLUG, getCollection, productsInCollection, type Catalog } from "../../../data/catalog";
import { getCatalog, getSiteContent } from "../../../lib/server/data";

const allProducts = {
  slug: ALL_PRODUCTS_SLUG,
  name: "All Products",
  icon: "🛍️",
  description: "Browse our complete range of customized gifts, corporate merchandise and printing machines.",
};

const findCollection = (cat: Catalog, slug: string) =>
  slug === ALL_PRODUCTS_SLUG ? allProducts : getCollection(cat, slug);

export async function generateStaticParams() {
  const { collections } = await getCatalog();
  return [{ slug: ALL_PRODUCTS_SLUG }, ...collections.map((c) => ({ slug: c.slug }))];
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = findCollection(await getCatalog(), slug);
  return c ? { title: `${c.name} | ShopeeFast`, description: c.description } : {};
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const [catalog, { contact }] = await Promise.all([getCatalog(), getSiteContent()]);
  const { collections } = catalog;
  const collection = findCollection(catalog, slug);
  if (!collection) notFound();

  const items = productsInCollection(catalog, slug);

  return (
    <>
      <section className="bg-gradient-to-r from-blue-900 to-blue-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="[&_a]:text-blue-200 [&_a:hover]:text-white [&_span]:text-blue-200">
            <Breadcrumb items={[{ label: collection.name }]} />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">
            {collection.icon} {collection.name}
          </h1>
          <p className="mt-3 max-w-2xl text-blue-100">{collection.description}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[240px_1fr]">
        {/* Sidebar: collections list */}
        <aside className="hidden lg:block">
          <h2 className="mb-3 font-bold text-slate-900">Collections</h2>
          <ul className="space-y-1 text-sm">
            {[allProducts, ...collections].map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/collections/${c.slug}`}
                  className={`block rounded-lg px-3 py-2 ${
                    c.slug === slug ? "bg-blue-800 font-semibold text-white" : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
                  }`}
                >
                  {c.icon} {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <div>
          {items.length > 0 ? (
            <SortableProducts products={items} />
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center">
              <p className="text-5xl">{collection.icon}</p>
              <p className="mt-4 font-semibold text-slate-800">Products coming soon</p>
              <p className="mt-1 text-sm text-slate-500">
                Contact us for custom orders in this category.
              </p>
              <a
                href={`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(`I'm interested in ${collection.name}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-block rounded-full bg-green-600 px-6 py-2.5 font-semibold text-white hover:bg-green-700"
              >
                Ask on WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
