// Store languages: English (default, URLs unchanged) and Urdu (URLs under /ur, right-to-left).
// UI text lives in ./dictionary; product / collection / banner text comes from the database,
// where the Urdu version is optional (falls back to English).

import type { Catalog } from "../data/catalog";
import type { Banner, ContactSettings } from "../lib/types";
import { dictionaries, type Dict } from "./dictionary";

export const LANGS = ["en", "ur"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

export const dirOf = (lang: Lang) => (lang === "ur" ? "rtl" : "ltr");
export const getDict = (lang: Lang): Dict => dictionaries[lang];

// Store path for a language: "/products/mug" → "/ur/products/mug" in Urdu.
// External links, "#anchors" and empty links are returned unchanged.
export function localePath(lang: Lang, path: string) {
  if (lang === "en" || !path.startsWith("/") || path.startsWith("//")) return path;
  if (path === "/") return "/ur";
  if (path.startsWith("/#") || path.startsWith("/?")) return "/ur" + path.slice(1);
  return "/ur" + path;
}

// The same page in the other language (path as shown in the browser).
export function switchLangPath(pathname: string, to: Lang) {
  const base = pathname.replace(/^\/(?:en|ur)(?=\/|$)/, "") || "/";
  return localePath(to, base);
}

const pick = (lang: Lang, en: string, ur?: string) => (lang === "ur" && ur?.trim() ? ur : en);

// Catalog with names/descriptions in the chosen language (Urdu where filled in, else English).
export function localizeCatalog(cat: Catalog, lang: Lang): Catalog {
  if (lang === "en") return cat;
  return {
    products: cat.products.map((p) => ({
      ...p,
      name: pick(lang, p.name, p.nameUr),
      description: lang === "ur" && p.descriptionUr?.trim() ? p.descriptionUr : p.description,
    })),
    collections: cat.collections.map((c) => ({
      ...c,
      name: pick(lang, c.name, c.nameUr),
      description: pick(lang, c.description, c.descriptionUr),
    })),
  };
}

export function localizeBanners(banners: Banner[], lang: Lang): Banner[] {
  if (lang === "en") return banners;
  return banners.map((b) => ({
    ...b,
    title: pick(lang, b.title, b.titleUr),
    subtitle: pick(lang, b.subtitle, b.subtitleUr),
    cta: pick(lang, b.cta, b.ctaUr),
  }));
}

export function localizeContact(c: ContactSettings, lang: Lang): ContactSettings {
  if (lang === "en") return c;
  return { ...c, announcement: pick(lang, c.announcement, c.announcementUr) };
}

export type { Dict };
