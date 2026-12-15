// Input checks for admin API requests. Each function returns a clean object
// (only known fields, correct types) or throws a ValidationError with a readable message.

import {
  BILL_STATUSES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type Banner,
  type Bill,
  type BillSettings,
  type Collection,
  type ContactSettings,
  type OrderStatus,
  type Product,
} from "../types";
import { isCloudinaryVideo, MAX_VIDEOS, TIKTOK_ID, YOUTUBE_ID, type ProductVideo } from "../videos";

export class ValidationError extends Error {}

type In = Record<string, unknown>;
const obj = (v: unknown): In => (v && typeof v === "object" && !Array.isArray(v) ? (v as In) : {});

function str(v: unknown, field: string, { required = false, max = 500 } = {}): string {
  const s = typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
  if (required && !s) throw new ValidationError(`${field} is required`);
  if (s.length > max) throw new ValidationError(`${field} is too long (max ${max} characters)`);
  return s;
}
const optStr = (v: unknown, field: string, max = 500) => str(v, field, { max }) || undefined;

function num(v: unknown, field: string, { min = 0, max = 1e12, int = false } = {}): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new ValidationError(`${field} must be a number ≥ ${min}`);
  if (int && !Number.isInteger(n)) throw new ValidationError(`${field} must be a whole number`);
  return n;
}

function slug(v: unknown, field = "URL"): string {
  const s = str(v, field, { required: true, max: 120 });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) throw new ValidationError(`${field} may only contain a-z, 0-9 and dashes`);
  return s;
}

function id(v: unknown, field = "ID"): string {
  const s = str(v, field, { required: true, max: 60 });
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new ValidationError(`${field} has invalid characters`);
  return s;
}

function oneOf<T extends string>(v: unknown, list: readonly T[], field: string): T {
  if (!list.includes(v as T)) throw new ValidationError(`${field} must be one of: ${list.join(", ")}`);
  return v as T;
}

const strList = (v: unknown, field: string, max = 50) => {
  if (v == null) return undefined;
  if (!Array.isArray(v) || v.length > max) throw new ValidationError(`${field} must be a list`);
  return v.map((x) => str(x, field)).filter(Boolean);
};

// Image: an https:// link (Cloudinary or any site) or a path in /public (e.g. /products/mug.png).
function imageUrl(v: unknown, field: string): string | undefined {
  const s = str(v, field, { max: 1000 });
  if (!s) return undefined;
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    if (new URL(s).protocol === "https:") return s;
  } catch {}
  throw new ValidationError(`${field} must be an https:// link or a path starting with /`);
}
const imageList = (v: unknown, field: string, max = 20) =>
  strList(v, field, max)?.map((s) => imageUrl(s, field)).filter((s): s is string => Boolean(s));

const date = (v: unknown, field: string) => {
  const s = str(v, field, { required: true, max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new ValidationError(`${field} must be YYYY-MM-DD`);
  return s;
};

// Videos: an uploaded Cloudinary video URL, or a YouTube / TikTok video ID.
function videos(v: unknown): ProductVideo[] | undefined {
  if (v == null) return undefined;
  if (!Array.isArray(v) || v.length > MAX_VIDEOS) throw new ValidationError(`Videos: up to ${MAX_VIDEOS} allowed`);
  const list = v.map((x, i): ProductVideo => {
    const r = obj(x);
    const n = i + 1;
    if (r.kind === "upload") {
      const url = str(r.url, `Video ${n}`, { required: true, max: 1000 });
      if (!isCloudinaryVideo(url)) throw new ValidationError(`Video ${n}: not an uploaded video`);
      return { kind: "upload", url };
    }
    if (r.kind === "youtube" || r.kind === "tiktok") {
      const id = str(r.id, `Video ${n}`, { required: true, max: 40 });
      if (!(r.kind === "youtube" ? YOUTUBE_ID : TIKTOK_ID).test(id)) throw new ValidationError(`Video ${n}: invalid ${r.kind} link`);
      return { kind: r.kind, id };
    }
    throw new ValidationError(`Video ${n}: unknown type`);
  });
  return list.length ? list : undefined;
}

// ---------- resources ----------

export function product(raw: unknown): Product {
  const r = obj(raw);
  const price = num(r.price, "Price");
  const comparePrice = r.comparePrice == null || r.comparePrice === "" ? undefined : num(r.comparePrice, "Original price");
  if (comparePrice !== undefined && comparePrice <= price) {
    throw new ValidationError("Original price must be higher than the price (or leave it empty for no discount)");
  }
  return {
    slug: slug(r.slug),
    name: str(r.name, "Name", { required: true, max: 200 }),
    price,
    comparePrice,
    minQty: r.minQty == null || r.minQty === "" ? undefined : num(r.minQty, "Minimum quantity", { min: 1, int: true }),
    icon: str(r.icon, "Icon", { max: 16 }) || "📦",
    collections: (strList(r.collections, "Collections") ?? []).map((c) => slug(c, "Collection")),
    image: imageUrl(r.image, "Image"),
    images: imageList(r.images, "Images"),
    description: optStr(r.description, "Description", 5000),
    features: strList(r.features, "Features", 30),
    stock: r.stock == null || r.stock === "" ? undefined : num(r.stock, "Stock", { min: 0, max: 10_000_000, int: true }),
    videos: videos(r.videos),
    nameUr: optStr(r.nameUr, "Urdu name", 200),
    descriptionUr: optStr(r.descriptionUr, "Urdu description", 5000),
  };
}

export function collection(raw: unknown): Collection {
  const r = obj(raw);
  return {
    slug: slug(r.slug),
    name: str(r.name, "Name", { required: true, max: 200 }),
    icon: str(r.icon, "Icon", { max: 16 }) || "🗂️",
    description: str(r.description, "Description", { max: 2000 }),
    images: imageList(r.images, "Images", 2),
    nameUr: optStr(r.nameUr, "Urdu name", 200),
    descriptionUr: optStr(r.descriptionUr, "Urdu description", 2000),
  };
}

// Order details sent by the dashboard or the website checkout. Product names and (for
// website orders) prices are filled in from the database by the server, not trusted here.
export type OrderInput = {
  customer: string;
  phone: string;
  city: string;
  address?: string;
  notes?: string;
  status: OrderStatus;
  date?: string;
  items: { productSlug: string; qty: number; price?: number }[];
};

export function orderInput(raw: unknown, { admin }: { admin: boolean }): OrderInput {
  const r = obj(raw);
  const items = Array.isArray(r.items) ? r.items : [];
  if (items.length === 0) throw new ValidationError("Add at least one product");
  if (items.length > 100) throw new ValidationError("Too many products in one order (max 100)");
  const phone = str(r.phone, "Phone", { required: true, max: 40 });
  if (phone.replace(/\D/g, "").length < 10) throw new ValidationError("Enter a valid phone number");
  const seen = new Set<string>();
  return {
    customer: str(r.customer, "Name", { required: true, max: 200 }),
    phone,
    city: str(r.city, "City", { required: true, max: 100 }),
    address: optStr(r.address, "Address", 500),
    notes: optStr(r.notes, "Notes", 2000),
    status: admin && r.status !== undefined ? oneOf(r.status, ORDER_STATUSES, "Status") : "Pending",
    date: admin && r.date ? date(r.date, "Date") : undefined,
    items: items.map((x, i) => {
      const it = obj(x);
      const productSlug = slug(it.productSlug, `Product ${i + 1}`);
      if (seen.has(productSlug)) throw new ValidationError("The same product is listed twice — change its quantity instead");
      seen.add(productSlug);
      return {
        productSlug,
        qty: num(it.qty, `Quantity of product ${i + 1}`, { min: 1, max: 1_000_000, int: true }),
        price: admin && it.price !== undefined && it.price !== "" ? num(it.price, `Price of product ${i + 1}`) : undefined,
      };
    }),
  };
}

export function bill(raw: unknown): Bill {
  const r = obj(raw);
  const c = obj(r.customer);
  const items = Array.isArray(r.items) ? r.items : [];
  if (items.length === 0) throw new ValidationError("Add at least one item");
  if (items.length > 200) throw new ValidationError("Too many items (max 200)");
  const dt = str(r.dateTime, "Date & time", { required: true, max: 16 });
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dt)) throw new ValidationError("Date & time is invalid");
  return {
    id: id(r.id, "Invoice No."),
    dateTime: dt,
    customer: {
      name: str(c.name, "Customer name", { required: true, max: 200 }),
      phone: str(c.phone, "Phone", { max: 40 }),
      address: str(c.address, "Address", { max: 300 }),
    },
    items: items.map((x, i) => {
      const it = obj(x);
      return {
        id: id(it.id ?? `i${i}`, "Item ID"),
        productSlug: optStr(it.productSlug, "Product", 120),
        description: str(it.description, `Item ${i + 1} description`, { required: true, max: 300 }),
        qty: num(it.qty, `Item ${i + 1} quantity`, { min: 1, int: true }),
        price: num(it.price, `Item ${i + 1} price`),
      };
    }),
    discount: num(r.discount ?? 0, "Discount"),
    taxPercent: num(r.taxPercent ?? 0, "Tax", { max: 100 }),
    delivery: num(r.delivery ?? 0, "Delivery"),
    advance: num(r.advance ?? 0, "Advance"),
    status: oneOf(r.status, BILL_STATUSES, "Status"),
    payment: oneOf(r.payment, PAYMENT_STATUSES, "Payment"),
    notes: str(r.notes, "Notes", { max: 2000 }),
    orderId: r.orderId ? id(r.orderId, "Order ID") : undefined,
  };
}

export function banner(raw: unknown): Banner {
  const r = obj(raw);
  const imageOnly = r.imageOnly === true;
  const image = imageUrl(r.image, "Image");
  if (imageOnly && !image) throw new ValidationError("An image-only banner needs an image");
  return {
    id: id(r.id, "Banner ID"),
    title: str(r.title, "Title", { required: !imageOnly, max: 120 }),
    subtitle: str(r.subtitle, "Subtitle", { max: 300 }),
    cta: str(r.cta, "Button text", { max: 40 }),
    href: str(r.href, "Button link", { max: 500 }),
    bg: str(r.bg, "Background", { max: 120 }),
    icon: str(r.icon, "Icon", { max: 16 }),
    image,
    active: r.active !== false,
    titleUr: optStr(r.titleUr, "Urdu title", 120),
    subtitleUr: optStr(r.subtitleUr, "Urdu subtitle", 300),
    ctaUr: optStr(r.ctaUr, "Urdu button text", 40),
    imageOnly: imageOnly || undefined,
  };
}

export function contact(raw: unknown): ContactSettings {
  const r = obj(raw);
  const phones = (strList(r.phones, "Phones", 10) ?? []).filter(Boolean);
  if (phones.length === 0) throw new ValidationError("Add at least one phone number");
  const whatsapp = str(r.whatsapp, "WhatsApp").replace(/\D/g, "");
  if (!/^92\d{10}$/.test(whatsapp)) throw new ValidationError("WhatsApp must be like 923234133445");
  const email = str(r.email, "Email", { required: true, max: 200 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError("Email is invalid");
  return {
    phones,
    whatsapp,
    email,
    supportHours: str(r.supportHours, "Support hours", { max: 100 }),
    announcement: str(r.announcement, "Announcement", { required: true, max: 500 }),
    announcementUr: optStr(r.announcementUr, "Urdu announcement", 500),
    branches: (Array.isArray(r.branches) ? r.branches : []).slice(0, 50).map((x) => {
      const b = obj(x);
      return {
        id: id(b.id, "Branch ID"),
        name: str(b.name, "Branch name", { required: true, max: 120 }),
        address: str(b.address, "Branch address", { required: true, max: 300 }),
        phone: optStr(b.phone, "Branch phone", 40),
        mapUrl: optStr(b.mapUrl, "Map link", 1000),
      };
    }),
    socials: (Array.isArray(r.socials) ? r.socials : []).slice(0, 10).map((x) => {
      const s = obj(x);
      return { name: str(s.name, "Social name", { required: true, max: 40 }), url: str(s.url, "Social link", { max: 500 }) };
    }),
  };
}

export function billSettings(raw: unknown): BillSettings {
  const r = obj(raw);
  return {
    companyName: str(r.companyName, "Company name", { required: true, max: 120 }),
    tagline: str(r.tagline, "Tagline", { max: 200 }),
    address: str(r.address, "Address", { max: 300 }),
    phone: str(r.phone, "Phone", { max: 120 }),
    email: str(r.email, "Email", { max: 200 }),
    terms: str(r.terms, "Terms", { max: 2000 }),
    footer: str(r.footer, "Footer", { max: 200 }),
  };
}
