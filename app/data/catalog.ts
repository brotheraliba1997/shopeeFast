// Catalog: collections + products. URLs follow the live site:
//   /collections/<slug>   and   /products/<slug>
// Images: put files in /public/products/ and set `image: "/products/<file>"`.

import type { ProductVideo } from "../lib/videos";

export type Collection = {
  slug: string;
  name: string;
  icon: string;
  description: string;
  images?: string[]; // [0] = tile image, [1] = image shown on hover
  nameUr?: string; // Urdu (optional; English is shown when empty)
  descriptionUr?: string;
};

export type Product = {
  slug: string;
  name: string;
  price: number;
  comparePrice?: number; // original price before discount (shown crossed out); not set = no discount
  minQty?: number;
  icon: string;
  collections: string[];
  image?: string; // main image (used on cards)
  images?: string[]; // extra gallery images on the product page
  description?: string;
  features?: string[];
  stock?: number; // pieces in stock; not set = not tracked (unlimited)
  videos?: ProductVideo[]; // uploaded clips and/or YouTube / TikTok links, shown in the gallery
  nameUr?: string; // Urdu (optional; English is shown when empty)
  descriptionUr?: string;
};

// Can at least the minimum quantity be ordered?
export const inStock = (p: Pick<Product, "stock" | "minQty">) => p.stock == null || p.stock >= (p.minQty ?? 1);

export const ALL_PRODUCTS_SLUG = "customized-gifts-products";

// How many collections the store menu shows directly; the rest go under "More".
export const NAV_LIMIT = 5;

export const collections: Collection[] = [
  {
    slug: "drinkware-collection",
    name: "Drink Ware & Essentials",
    icon: "☕",
    description: "Customized mugs, water bottles and tumblers printed with your logo — perfect for corporate gifting and promotions.",
  },
  {
    slug: "custom-apparel-bags",
    name: "Apparel & Bags",
    icon: "👜",
    description: "Branded polo shirts, caps, t-shirts and bags for your team, events and campaigns.",
  },
  {
    slug: "corporate-stationery",
    name: "Corporate Stationery",
    icon: "📒",
    description: "Diaries, notebooks, pens and office stationery customized with your brand.",
  },
  {
    slug: "custom-home-office-decor",
    name: "Home & Office Decor",
    icon: "🖼️",
    description: "Custom printed decor items for homes and offices.",
  },
  {
    slug: "custom-corporate-keychains",
    name: "Keychains",
    icon: "🔑",
    description: "Metal, leather and wooden keychains with laser engraving or printing.",
  },
  {
    slug: "corporate-gift-boxes",
    name: "Corporate Gift Box",
    icon: "🎁",
    description: "Ready-to-gift corporate boxes combining drinkware, apparel and stationery.",
  },
  {
    slug: "printing-machinery-material",
    name: "Printing Machinery & Material",
    icon: "🖨️",
    description: "Heat press, sublimation and UV printing machines to start your own printing business.",
  },
];

export const products: Product[] = [
  // Drinkware
  { slug: "temperature-water-bottle", name: "Temperature Water Bottle", price: 620, minQty: 50, icon: "🧴", collections: ["drinkware-collection"] },
  { slug: "mat-mug", name: "Mat Mug with Laser Printing", price: 500, minQty: 50, icon: "☕", collections: ["drinkware-collection"] },
  { slug: "push-button-water-bottle", name: "Push Button Water Bottle", price: 1200, minQty: 50, icon: "🥤", collections: ["drinkware-collection"] },
  { slug: "tumbler", name: "Multi Colour Tumbler with Straw & Handle", price: 1600, icon: "🥤", collections: ["drinkware-collection"] },
  { slug: "heart-handle-mug", name: "Sublimation Heart Handle Mug", price: 420, icon: "☕", collections: ["drinkware-collection"] },
  { slug: "customized-white-ceramic-mug-printing", name: "Customized White Ceramic Mug", price: 320, icon: "☕", collections: ["drinkware-collection"] },
  { slug: "stainless-stell-travel-tumbler", name: "Stainless Steel Travel Tumbler", price: 1600, icon: "🥤", collections: ["drinkware-collection"] },
  { slug: "dori-sports-bottle", name: "Dori Sports Bottle", price: 820, icon: "🧴", collections: ["drinkware-collection"] },

  // Stationery
  { slug: "customized-china-diary-logo-printing", name: "Premium Corporate Diary", price: 350, minQty: 50, icon: "📔", collections: ["corporate-stationery"] },

  // Keychains
  { slug: "black-oval-keychain-with-hook", name: "Black Oval Keychain with Hook (SF307)", price: 310, icon: "🔑", collections: ["custom-corporate-keychains"] },
  { slug: "keychain-with-inner-silver", name: "Keychain with Inner Silver (SF335)", price: 80, icon: "🔑", collections: ["custom-corporate-keychains"] },
  { slug: "rounded-corners-keychain", name: "Rounded Corners Keychain (SF323)", price: 185, icon: "🔑", collections: ["custom-corporate-keychains"] },
  { slug: "leather-keychain", name: "Leather Keychain (SF311)", price: 230, icon: "🔑", collections: ["custom-corporate-keychains"] },
  { slug: "wooden-metal-rectangular-keychain", name: "Wooden & Metal Rectangular Keychain", price: 380, icon: "🔑", collections: ["custom-corporate-keychains"] },
  { slug: "square-black-metal-keychain", name: "Square Black Metal Keychain", price: 280, icon: "🔑", collections: ["custom-corporate-keychains"] },

  // Machines
  { slug: "5-in-1-heat-press-machine", name: "5 in 1 Heat Press Machine", price: 35000, icon: "⚙️", collections: ["printing-machinery-material"] },
  { slug: "5-station-mug-heat-press-machine", name: "5 Station Mug Heat Press Machine", price: 60000, icon: "⚙️", collections: ["printing-machinery-material"] },
  { slug: "double-mug-heat-press-machine", name: "Double Mug Heat Press Machine", price: 35000, icon: "⚙️", collections: ["printing-machinery-material"] },
  { slug: "single-mug-heat-press-machine", name: "Single Mug Heat Press Machine", price: 12000, icon: "⚙️", collections: ["printing-machinery-material"] },
  { slug: "uv-flatbed-printer-6090", name: "UV Flatbed Printer 6090", price: 1300000, icon: "🖨️", collections: ["printing-machinery-material"] },
  { slug: "uv-laser-marking-machine", name: "UV Laser Marking Machine", price: 750000, icon: "🖨️", collections: ["printing-machinery-material"] },
];

// Home page sections (by slug)
export const homeSections = {
  popular: ["temperature-water-bottle", "mat-mug", "push-button-water-bottle"],
  newArrivals: [
    "customized-china-diary-logo-printing", "push-button-water-bottle", "tumbler", "mat-mug",
    "heart-handle-mug", "customized-white-ceramic-mug-printing", "black-oval-keychain-with-hook",
    "stainless-stell-travel-tumbler", "dori-sports-bottle", "leather-keychain",
  ],
};

// Helpers — take the catalog (from the database, or the defaults above) as the first argument.
export type Catalog = { products: Product[]; collections: Collection[] };
export const defaultCatalog: Catalog = { products, collections };

export const getCollection = (cat: Catalog, slug: string) => cat.collections.find((c) => c.slug === slug);
export const getProduct = (cat: Catalog, slug: string) => cat.products.find((p) => p.slug === slug);
export const productsBySlugs = (cat: Catalog, slugs: string[]) =>
  slugs.map((s) => getProduct(cat, s)).filter((p): p is Product => Boolean(p));
export const productsInCollection = (cat: Catalog, slug: string) =>
  slug === ALL_PRODUCTS_SLUG ? cat.products : cat.products.filter((p) => p.collections.includes(slug));

// All gallery images: main image first, then extras (no duplicates).
export const productImages = (p: Product) =>
  [...new Set([p.image, ...(p.images ?? [])].filter((s): s is string => Boolean(s)))];

// Discount in whole percent (e.g. 8 for "-8%"), or 0 when there is no discount.
export const discountPercent = (p: Pick<Product, "price" | "comparePrice">) =>
  p.comparePrice && p.comparePrice > p.price ? Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100) : 0;

export const formatPrice = (n: number) =>
  "Rs." + n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
