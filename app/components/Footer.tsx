import Link from "next/link";
import { ALL_PRODUCTS_SLUG } from "../data/catalog";
import type { ContactSettings } from "../lib/types";

const shopLinks = [
  { label: "Home", href: "/" },
  { label: "Products", href: `/collections/${ALL_PRODUCTS_SLUG}` },
  { label: "Our Clients", href: "/#clients" },
  { label: "Contact", href: "#contact" },
];

export default function Footer({ contact }: { contact: ContactSettings }) {
  const { branches } = contact;
  const socials = contact.socials.filter((s) => s.url.trim());
  return (
    <footer id="contact" className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-2xl font-extrabold">
            <span className="text-white">Shopee</span>
            <span className="text-orange-500">Fast</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed">
            Custom printing, corporate gifting, bulk orders and printing machinery — delivered nationwide.
          </p>
          <div className="mt-5 flex gap-3 text-sm">
            {socials.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-slate-800 px-3 py-1 hover:bg-orange-500 hover:text-white">
                {s.name}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-bold uppercase text-white">Shop</h3>
          <ul className="space-y-2 text-sm">
            {shopLinks.map((l) => (
              <li key={l.label}><Link href={l.href} className="hover:text-orange-400">{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-bold uppercase text-white">Our Locations</h3>
          <ul className="space-y-3 text-sm">
            {branches.map((b) => (
              <li key={b.id}>
                <p className="font-semibold text-white">{b.name}</p>
                <p>
                  📍{" "}
                  {b.mapUrl ? (
                    <a href={b.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-orange-400">
                      {b.address}
                    </a>
                  ) : (
                    b.address
                  )}
                </p>
                {b.phone && <p>📞 {b.phone}</p>}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-bold uppercase text-white">Contact Us</h3>
          <ul className="space-y-2 text-sm">
            {contact.phones.map((p) => (
              <li key={p}>📞 {p}</li>
            ))}
            <li>✉️ {contact.email}</li>
            <li className="pt-2 font-semibold text-orange-400">{contact.supportHours}</li>
          </ul>
          <div className="mt-4 flex gap-2 text-xs font-bold">
            <span className="rounded bg-white px-2 py-1 text-blue-900">VISA</span>
            <span className="rounded bg-white px-2 py-1 text-red-600">Mastercard</span>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
        © 2026 ShopeeFast Print Solutions. All rights reserved.
      </div>
    </footer>
  );
}
