// Shared data types (used by the database models, APIs, dashboard and store).

export type { Collection, Product } from "../data/catalog";

export type OrderStatus = "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
export const ORDER_STATUSES: OrderStatus[] = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

export type OrderItem = { productSlug: string; name: string; qty: number; price: number };

export type Order = {
  id: string; // SF-1001 (assigned by the server)
  customer: string;
  phone: string;
  city: string;
  address?: string;
  items: OrderItem[];
  status: OrderStatus;
  date: string; // YYYY-MM-DD
  notes?: string;
  source: "website" | "admin";
  billId?: string; // bill created for this order (INV-0001)
};

export const orderTotal = (o: Pick<Order, "items">) => o.items.reduce((s, i) => s + i.qty * i.price, 0);

// Order status → status of its bill.
export const BILL_STATUS_FOR_ORDER: Record<OrderStatus, BillStatus> = {
  Pending: "Pending",
  Processing: "Processing",
  Shipped: "Ready",
  Delivered: "Delivered",
  Cancelled: "Cancelled",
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
  titleUr?: string; // Urdu (optional)
  subtitleUr?: string;
  ctaUr?: string;
  imageOnly?: boolean; // show only the image: no text, button, icon or colour
};

export type Branch = { id: string; name: string; address: string; phone?: string; mapUrl?: string };
export type Social = { name: string; url: string };

export type ContactSettings = {
  phones: string[];
  whatsapp: string; // e.g. 923234133445
  email: string;
  supportHours: string;
  announcement: string;
  announcementUr?: string; // Urdu (optional)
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
  orderId?: string; // order this bill was generated from (SF-1001)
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
