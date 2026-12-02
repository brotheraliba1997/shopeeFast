"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { useLang } from "../i18n/LangProvider";
import { ChevronLeft, ChevronRight, FlameIcon } from "./icons";

const arrowBtn =
  "rounded-full border border-slate-300 p-1 text-slate-700 hover:border-brand-700 hover:bg-brand-700 hover:text-white";

// Section heading: flame + title at the start, optional "View All" and slider arrows at the end.
export function RailHeading({
  title,
  viewAllHref,
  onPrev,
  onNext,
}: {
  title: string;
  viewAllHref?: string;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const { t } = useLang();
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-1.5 text-lg font-semibold text-slate-900 sm:text-xl">
        <FlameIcon className="h-5 w-5 shrink-0 text-orange-500" />
        {title}
      </h2>
      <div className="flex items-center gap-3">
        {viewAllHref && (
          <Link href={viewAllHref} className="whitespace-nowrap text-xs font-semibold text-brand-700 hover:underline sm:text-sm">
            {t.viewAll}
          </Link>
        )}
        {onPrev && onNext && (
          <div className="flex gap-1.5">
            <button type="button" onClick={onPrev} aria-label={t.previous(title)} className={arrowBtn}>
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <button type="button" onClick={onNext} aria-label={t.next(title)} className={arrowBtn}>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Horizontal slider of cards (each child wrapped in a RAIL_SLOT div); swipe or use the arrows.
// In Urdu (right-to-left) "next" scrolls towards the left.
export default function ProductRail({
  title,
  viewAllHref,
  children,
}: {
  title: string;
  viewAllHref?: string;
  children: ReactNode;
}) {
  const { rtl } = useLang();
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: -1 | 1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: (rtl ? -dir : dir) * el.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div>
      <RailHeading title={title} viewAllHref={viewAllHref} onPrev={() => scroll(-1)} onNext={() => scroll(1)} />
      <div ref={track} className="no-scrollbar -mx-1 flex snap-x snap-mandatory overflow-x-auto scroll-smooth">
        {children}
      </div>
    </div>
  );
}
