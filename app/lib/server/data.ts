// Cached reads for the public store. Admin writes call revalidateTag(...) so changes show up.
// Without MONGODB_URI the store falls back to the built-in default content.

import { cacheTag } from "next/cache";
import type { Catalog } from "../../data/catalog";
import type { Banner, ContactSettings, SiteContent } from "../types";
import { connectDb, isDbConfigured } from "./db";
import { defaultCatalog, defaultSiteContent } from "../defaults";
import { BannerModel, CollectionModel, HIDDEN, ProductModel, SettingsModel } from "./models";

export const TAGS = { catalog: "catalog", site: "site" } as const;

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(TAGS.catalog);
  if (!isDbConfigured()) return defaultCatalog;

  await connectDb();
  const [products, collections] = await Promise.all([
    ProductModel.find({}, HIDDEN).sort({ order: 1, _id: 1 }).lean(),
    CollectionModel.find({}, HIDDEN).sort({ order: 1, _id: 1 }).lean(),
  ]);
  return { products, collections } as unknown as Catalog;
}

export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(TAGS.site);
  if (!isDbConfigured()) return defaultSiteContent();

  await connectDb();
  const [banners, settings] = await Promise.all([
    BannerModel.find({}, HIDDEN).sort({ order: 1, _id: 1 }).lean(),
    SettingsModel.findById("site").lean(),
  ]);
  return {
    banners: banners as unknown as Banner[],
    contact: (settings?.contact as ContactSettings) ?? defaultSiteContent().contact,
  };
}
