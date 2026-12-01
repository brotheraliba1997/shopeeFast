import { revalidateTag } from "next/cache";
import type { Model } from "mongoose";
import { TAGS } from "./data";
import { BannerModel, BillModel, CollectionModel, OrderModel, ProductModel } from "./models";
import * as v from "./validate";

type Doc = Record<string, unknown>;

export type Resource = {
  model: Model<Doc>;
  key: "slug" | "id";
  validate: (raw: unknown) => Doc;
  sort: Record<string, 1 | -1>;
  tag?: string; // store cache to refresh after a change
  newOrder?: () => number; // sort position for new records
};

const m = (x: unknown) => x as Model<Doc>;
const asDoc = <T,>(fn: (raw: unknown) => T) => fn as unknown as (raw: unknown) => Doc;

export const RESOURCES: Record<string, Resource> = {
  products: { model: m(ProductModel), key: "slug", validate: asDoc(v.product), sort: { order: 1, _id: 1 }, tag: TAGS.catalog, newOrder: () => -Date.now() },
  collections: { model: m(CollectionModel), key: "slug", validate: asDoc(v.collection), sort: { order: 1, _id: 1 }, tag: TAGS.catalog, newOrder: () => Date.now() },
  banners: { model: m(BannerModel), key: "id", validate: asDoc(v.banner), sort: { order: 1, _id: 1 }, tag: TAGS.site, newOrder: () => Date.now() },
  // Orders are written through app/api/admin/orders (stock + bill logic); listed from here.
  orders: { model: m(OrderModel), key: "id", validate: () => { throw new v.ValidationError("Use /api/admin/orders"); }, sort: { date: -1, id: -1 } },
  bills: { model: m(BillModel), key: "id", validate: asDoc(v.bill), sort: { dateTime: -1, id: -1 } },
};

export const refresh = (tag?: string) => {
  if (tag) revalidateTag(tag, { expire: 0 });
};

// $set the defined fields and $unset the ones that were cleared (e.g. a removed image).
export function toUpdate(doc: Doc) {
  const $set: Doc = {};
  const $unset: Record<string, ""> = {};
  for (const [k, val] of Object.entries(doc)) {
    if (val === undefined) $unset[k] = "";
    else $set[k] = val;
  }
  return Object.keys($unset).length ? { $set, $unset } : { $set };
}
