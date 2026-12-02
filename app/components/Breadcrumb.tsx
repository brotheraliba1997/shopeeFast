"use client";

import Link from "next/link";
import { useLang } from "../i18n/LangProvider";

// Links in `items` must already be in the page language (localePath).
export default function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  const { t, lp } = useLang();
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
      <Link href={lp("/")} className="hover:text-brand-800">{t.home}</Link>
      {items.map((it) => (
        <span key={it.label}>
          <span className="mx-2">/</span>
          {it.href ? (
            <Link href={it.href} className="hover:text-brand-800">{it.label}</Link>
          ) : (
            <span className="text-slate-800">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
