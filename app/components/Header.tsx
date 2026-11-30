"use client";

import Link from "next/link";
import { useState } from "react";
import { ALL_PRODUCTS_SLUG } from "../data/catalog";
import { navMenu as baseMenu } from "../data/home";

export default function Header({
  announcement,
  phones,
  collections,
}: {
  announcement: string;
  phones: string[];
  collections: { slug: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);

  // "Products" dropdown lists the collections from the database.
  const navMenu = baseMenu.map((item) =>
    item.label === "Products"
      ? {
          ...item,
          href: `/collections/${ALL_PRODUCTS_SLUG}`,
          children: collections.map((c) => ({ label: c.name, href: `/collections/${c.slug}` })),
        }
      : item,
  );
  const contact = { phones };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Announcement bar (scrolling) */}
      <div className="overflow-hidden bg-blue-900 py-2 text-xs font-semibold tracking-wide text-white">
        <div className="marquee flex w-max gap-16 whitespace-nowrap">
          {Array.from({ length: 4 }).map((_, i) => (
            <span key={i}>{announcement}</span>
          ))}
        </div>
      </div>

      {/* Top row: logo, search, actions */}
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <button
          className="text-2xl lg:hidden"
          aria-label="Menu"
          onClick={() => setOpen((o) => !o)}
        >
          ☰
        </button>

        <Link href="/" className="shrink-0 text-2xl font-extrabold tracking-tight">
          <span className="text-blue-800">Shopee</span>
          <span className="text-orange-500">Fast</span>
        </Link>

        <form className="mx-4 hidden flex-1 md:flex" onSubmit={(e) => e.preventDefault()}>
          <input
            type="search"
            placeholder="Search products..."
            className="w-full rounded-l-full border border-slate-300 px-5 py-2 text-sm outline-none focus:border-blue-700"
          />
          <button className="rounded-r-full bg-blue-800 px-5 text-sm font-semibold text-white hover:bg-blue-900">
            Search
          </button>
        </form>

        <div className="ml-auto flex items-center gap-5 text-sm">
          <div className="hidden text-right xl:block">
            <p className="text-xs text-slate-500">Call / WhatsApp</p>
            <p className="font-semibold text-blue-900">{contact.phones.join(" | ")}</p>
          </div>
          <Link href="/login" className="hidden sm:block hover:text-blue-800">👤 Sign In</Link>
          <a href="#" className="hidden sm:block hover:text-blue-800">♡ Wishlist</a>
          <a href="#" className="relative hover:text-blue-800">
            🛒 Cart
            <span className="absolute -right-3 -top-2 rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">
              0
            </span>
          </a>
        </div>
      </div>

      {/* Navigation */}
      <nav className={`border-t border-slate-100 ${open ? "block" : "hidden"} lg:block`}>
        <ul className="mx-auto flex max-w-7xl flex-col px-4 lg:flex-row lg:gap-8">
          {navMenu.map((item) => (
            <li key={item.label} className="group relative">
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="block py-3 text-sm font-semibold uppercase text-slate-700 hover:text-blue-800"
              >
                {item.label} {item.children && "▾"}
              </Link>
              {item.children && (
                <ul className="hidden min-w-60 rounded-b-lg bg-white py-2 shadow-lg group-hover:block lg:absolute lg:left-0 lg:top-full">
                  {item.children.map((c) => (
                    <li key={c.label}>
                      <Link
                        href={c.href}
                        onClick={() => setOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-600 hover:bg-blue-50 hover:text-blue-800"
                      >
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
