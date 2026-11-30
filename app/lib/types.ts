// Shared data types (used by the database models, APIs, dashboard and store).

export type { Collection, Product } from "../data/catalog";

export type OrderStatus = "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
export const ORDER_STATUSES: OrderStatus[] = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

export type Order = {
  id: string;
  customer: string;
  phone: string;
  city: string;
  productSlug: string;
  productName: string;
  qty: number;
  price: number;
  status: OrderStatus;
  date: string; // YYYY-MM-DD
  notes?: string;
};

export type Banner = {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  bg: string; // tailwind gradient classes
  icon: string;
  image?: string;
  active: boolean;
};

export type Branch = { id: string; name: string; address: string; phone?: string; mapUrl?: string };
export type Social = { name: string; url: string };

export type ContactSettings = {
  phones: string[];
  whatsapp: string; // e.g. 923234133445
  email: string;
  supportHours: string;
  announcement: string;
  branches: Branch[];
  socials: Social[];
};

export type BillItem = { id: string; productSlug?: string; description: string; qty: number; price: number };
export type BillStatus = "Pending" | "Processing" | "Ready" | "Delivered" | "Cancelled";
export const BILL_STATUSES: BillStatus[] = ["Pending", "Processing", "Ready", "Delivered", "Cancelled"];
export type PaymentStatus = "Unpaid" | "Partially Paid" | "Paid";
export const PAYMENT_STATUSES: PaymentStatus[] = ["Unpaid", "Partially Paid", "Paid"];

export type Bill = {
  id: string; // INV-0001
  dateTime: string; // "YYYY-MM-DDTHH:mm"
  customer: { name: string; phone: string; address: string };
  items: BillItem[];
  discount: number;
  taxPercent: number;
  delivery: number;
  advance: number;
  status: BillStatus;
  payment: PaymentStatus;
  notes: string;
};

export type BillSettings = {
  companyName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  terms: string;
  footer: string;
};

// Everything the public store needs besides products/collections.
export type SiteContent = { banners: Banner[]; contact: ContactSettings };
