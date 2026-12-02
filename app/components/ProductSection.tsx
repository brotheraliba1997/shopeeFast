import type { Product } from "../data/catalog";
import type { Lang } from "../i18n";
import ProductCard from "./ProductCard";
import ProductRail, { RailHeading } from "./ProductRail";

// One slot in a ProductRail: 2 visible on phones, 3 on tablets, 4 on desktop.
export const RAIL_SLOT = "w-1/2 shrink-0 snap-start px-1.5 sm:w-1/3 lg:w-1/4";

export function SectionTitle({ title, viewAllHref }: { title: string; viewAllHref?: string }) {
  return <RailHeading title={title} viewAllHref={viewAllHref} />;
}

// Full width: 5 per row on desktop. "withSidebar" (collection pages): up to 4.
export function ProductGrid({
  products,
  lang,
  withSidebar = false,
}: {
  products: Product[];
  lang: Lang;
  withSidebar?: boolean;
}) {
  const cols = withSidebar
    ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
    : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";
  return (
    <div className={`grid gap-3 ${cols}`}>
      {products.map((p) => (
        <ProductCard key={p.slug} product={p} lang={lang} />
      ))}
    </div>
  );
}

// A titled slider of products (home page sections, related products).
export default function ProductSection({
  title,
  products,
  lang,
  viewAllHref,
}: {
  title: string;
  products: Product[];
  lang: Lang;
  viewAllHref?: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <ProductRail title={title} viewAllHref={viewAllHref}>
        {products.map((p) => (
          <div key={p.slug} className={RAIL_SLOT}>
            <ProductCard product={p} lang={lang} />
          </div>
        ))}
      </ProductRail>
    </section>
  );
}
