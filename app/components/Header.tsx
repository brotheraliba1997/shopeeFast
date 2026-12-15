"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ALL_PRODUCTS_SLUG, NAV_LIMIT } from "../data/catalog";
import { switchLangPath } from "../i18n";
import { useLang } from "../i18n/LangProvider";
import type { Social } from "../lib/types";
import CartButton from "./cart/CartButton";
import { ChevronDown, MenuIcon, SearchIcon, UserIcon } from "./icons";

type NavLink = { label: string; href: string };
type NavItem = NavLink | { label: string; children: NavLink[] };

export default function Header({
  announcement,
  phones,
  whatsapp,
  socials,
  collections,
}: {
  announcement: string;
  phones: string[];
  whatsapp: string;
  socials: Social[];
  collections: { slug: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { lang, t, lp } = useLang();
  const pathname = usePathname();
  const otherLang = lang === "ur" ? "en" : "ur";

  // Nav bar: collections only (from the database). The first NAV_LIMIT are shown,
  // the rest go into a "More" dropdown.
  const items = collections
    .filter((c) => c.slug !== ALL_PRODUCTS_SLUG)
    .map((c) => ({ label: c.name, href: lp(`/collections/${c.slug}`) }));
  const navMenu: NavItem[] = [
    ...items.slice(0, NAV_LIMIT),
    ...(items.length > NAV_LIMIT ? [{ label: t.more, children: items.slice(NAV_LIMIT) }] : []),
  ];
  const links = socials.filter((s) => s.url.trim() && s.url !== "#");

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Top bar */}
      <div className="bg-brand-900 text-[11px] text-white sm:text-xs">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-1.5">
          {phones[0] && (
            <a href={`tel:${phones[0].replace(/[^\d+]/g, "")}`} className="hidden shrink-0 hover:underline md:block">
              {t.needHelp} <span dir="ltr" className="font-semibold">{phones[0]}</span>
            </a>
          )}
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="marquee flex w-max gap-16 whitespace-nowrap font-semibold tracking-wide">
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i}>🔥 {announcement}</span>
              ))}
            </div>
          </div>
          {links.length > 0 && (
            <div className="hidden shrink-0 gap-3 md:flex">
              {links.map((s) => (
                <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-brand-200">
                  {s.name}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Logo, search, actions */}
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-5">
        <button className="text-slate-700 lg:hidden" aria-label={t.menu} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <MenuIcon className="h-6 w-6" />
        </button>

        <Link href={lp("/")} dir="ltr" className="shrink-0 text-xl font-extrabold tracking-tight sm:text-2xl">
          <span className="text-brand-800">KTM</span>{" "}
          <span className="text-orange-500">Traders</span>
        </Link>

        <form className="hidden flex-1 md:flex" role="search" onSubmit={(e) => e.preventDefault()}>
          <input
            type="search"
            placeholder={t.searchPlaceholder}
            className="w-full rounded-s-md border border-e-0 border-slate-300 px-4 py-2 text-sm outline-none focus:border-brand-600"
          />
          <button aria-label={t.search} className="rounded-e-md bg-brand-800 px-3.5 text-white hover:bg-brand-900">
            <SearchIcon className="h-5 w-5" />
          </button>
        </form>

        <div className="ms-auto flex items-center gap-2 sm:gap-3">
          <Link
            href={switchLangPath(pathname, otherLang)}
            hrefLang={otherLang}
            lang={otherLang}
            className="rounded-md border border-brand-700 px-2.5 py-1 text-sm font-semibold text-brand-800 hover:bg-brand-50"
          >
            {t.otherLangLabel}
          </Link>
          <Link href="/login" aria-label={t.account} className="p-1.5 text-slate-700 hover:text-brand-700">
            <UserIcon className="h-6 w-6" />
          </Link>
          <CartButton />
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t.bulkQuoteMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-md bg-brand-800 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-brand-900 sm:block"
          >
            {t.getBulkQuote}
          </a>
        </div>
      </div>

      {/* Navigation */}
      <nav className={`bg-brand-800 text-white ${open ? "block" : "hidden"} lg:block`}>
        <ul className="mx-auto flex max-w-7xl flex-col px-4 lg:flex-row lg:flex-wrap lg:gap-x-6">
          {navMenu.map((item) =>
            "href" in item ? (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-white/10 py-2.5 text-[13px] font-medium hover:text-brand-200 lg:border-0"
                >
                  {item.label}
                </Link>
              </li>
            ) : (
              // "More" dropdown: opens on hover (desktop) or tap.
              <li
                key={item.label}
                className="group relative"
                onMouseLeave={() => setMoreOpen(false)}
              >
                <button
                  type="button"
                  aria-expanded={moreOpen}
                  onClick={() => setMoreOpen((o) => !o)}
                  className="flex w-full items-center gap-1 border-b border-white/10 py-2.5 text-[13px] font-medium hover:text-brand-200 lg:border-0"
                >
                  {item.label}
                  <ChevronDown className={`h-3.5 w-3.5 transition ${moreOpen ? "rotate-180" : ""}`} />
                </button>
                <ul
                  className={`${moreOpen ? "block" : "hidden"} z-10 min-w-56 rounded-md bg-white py-2 text-slate-700 shadow-lg lg:absolute lg:start-0 lg:top-full lg:group-hover:block lg:group-focus-within:block`}
                >
                  {item.children.map((c) => (
                    <li key={c.href}>
                      <Link
                        href={c.href}
                        onClick={() => {
                          setOpen(false);
                          setMoreOpen(false);
                        }}
                        className="block px-4 py-2 text-sm hover:bg-brand-50 hover:text-brand-800"
                      >
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ),
          )}
        </ul>
      </nav>
    </header>
  );
}
