import mongoose, { Schema, type Model } from "mongoose";
import type { Banner, Bill, BillSettings, Collection, ContactSettings, Order, Product } from "../types";

// `order` fields are internal sort keys and are never sent to the browser.
const opts = { versionKey: false, timestamps: true } as const;

const ProductSchema = new Schema<Product & { order: number }>(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    comparePrice: Number,
    minQty: Number,
    icon: { type: String, default: "📦" },
    collections: { type: [String], default: [], index: true },
    image: String,
    images: [String],
    description: String,
    features: [String],
    stock: Number, // not set = not tracked
    videos: { type: [{ _id: false, kind: String, url: String, id: String }], default: undefined },
    nameUr: String,
    descriptionUr: String,
    order: { type: Number, default: 0 },
  },
  opts,
);

const CollectionSchema = new Schema<Collection & { order: number }>(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    icon: { type: String, default: "🗂️" },
    description: { type: String, default: "" },
    images: [String],
    nameUr: String,
    descriptionUr: String,
    order: { type: Number, default: 0 },
  },
  opts,
);

const OrderSchema = new Schema<Order>(
  {
    id: { type: String, required: true, unique: true },
    customer: String,
    phone: String,
    city: String,
    address: String,
    items: [{ _id: false, productSlug: String, name: String, qty: Number, price: Number }],
    status: { type: String, index: true },
    date: { type: String, index: true },
    notes: String,
    source: { type: String, default: "admin" },
    billId: String,
  },
  opts,
);

const BillSchema = new Schema<Bill>(
  {
    id: { type: String, required: true, unique: true },
    dateTime: { type: String, index: true },
    customer: { name: String, phone: String, address: String },
    items: [{ _id: false, id: String, productSlug: String, description: String, qty: Number, price: Number }],
    discount: Number,
    taxPercent: Number,
    delivery: Number,
    advance: Number,
    status: String,
    payment: String,
    notes: String,
    orderId: { type: String, index: true },
  },
  opts,
);

// Sequence numbers for order / bill IDs: { _id: "order" | "bill", seq: number }.
const CounterSchema = new Schema<{ _id: string; seq: number }>({ _id: String, seq: Number }, { versionKey: false });

const BannerSchema = new Schema<Banner & { order: number }>(
  {
    id: { type: String, required: true, unique: true },
    title: String,
    subtitle: String,
    cta: String,
    href: String,
    bg: String,
    icon: String,
    image: String,
    active: { type: Boolean, default: true },
    titleUr: String,
    subtitleUr: String,
    ctaUr: String,
    imageOnly: Boolean,
    order: { type: Number, default: 0 },
  },
  opts,
);

// Single document { _id: "site" } holding contact + invoice settings.
type SettingsDoc = { _id: string; contact: ContactSettings; billSettings: BillSettings };
const SettingsSchema = new Schema<SettingsDoc>(
  { _id: String, contact: Schema.Types.Mixed, billSettings: Schema.Types.Mixed },
  opts,
);

type AdminDoc = { email: string; passwordHash: string; name: string };
const AdminSchema = new Schema<AdminDoc>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, default: "Admin" },
  },
  opts,
);

// Always (re)compile with the current schema. Re-using a model compiled earlier (e.g. before
// a hot reload in development) would silently drop fields that were added to the schema since.
const model = <T,>(name: string, schema: Schema<T>): Model<T> => {
  if (mongoose.models[name]) mongoose.deleteModel(name);
  return mongoose.model<T>(name, schema);
};

export const ProductModel = model("Product", ProductSchema);
export const CollectionModel = model("Collection", CollectionSchema);
export const OrderModel = model("Order", OrderSchema);
export const BillModel = model("Bill", BillSchema);
export const BannerModel = model("Banner", BannerSchema);
export const SettingsModel = model("Settings", SettingsSchema);
export const AdminModel = model("Admin", AdminSchema);
export const CounterModel = model("Counter", CounterSchema);

// Fields hidden from API/store output.
export const HIDDEN = { _id: 0, order: 0, createdAt: 0, updatedAt: 0 } as const;
