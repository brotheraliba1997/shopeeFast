"use client";

import CloudImage from "./CloudImage";
import { useState } from "react";

// Placeholder views used until real photos are added (each has its own background so switching is visible).
const placeholderViews = [
  { label: "Front", bg: "from-slate-50 to-blue-100", rotate: "" },
  { label: "Side", bg: "from-orange-50 to-amber-100", rotate: "-rotate-12" },
  { label: "Back", bg: "from-emerald-50 to-teal-100", rotate: "scale-x-[-1]" },
  { label: "Detail", bg: "from-violet-50 to-indigo-100", rotate: "rotate-12" },
];

export default function ProductGallery({
  name,
  icon,
  images,
}: {
  name: string;
  icon: string;
  images: string[];
}) {
  const [active, setActive] = useState(0);
  const hasImages = images.length > 0;
  const count = hasImages ? images.length : placeholderViews.length;

  const go = (i: number) => setActive((i + count) % count);

  return (
    <div>
      {/* Main image */}
      <div className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200">
        {hasImages ? (
          <div className="absolute inset-0 bg-white">
            <CloudImage
              key={images[active]}
              sizes="(max-width: 768px) 100vw, 50vw"
              src={images[active]}
              alt={`${name} - image ${active + 1}`}
              fill
              priority
              className="object-contain p-6 animate-[fadeIn_.3s_ease]"
            />
          </div>
        ) : (
          <div
            key={active}
            className={`flex h-full items-center justify-center bg-gradient-to-br ${placeholderViews[active].bg} animate-[fadeIn_.3s_ease]`}
          >
            <span className={`text-[160px] transition ${placeholderViews[active].rotate}`}>{icon}</span>
            <span className="absolute bottom-4 left-4 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700">
              {placeholderViews[active].label} view
            </span>
          </div>
        )}

        {count > 1 && (
          <>
            <button
              aria-label="Previous image"
              onClick={() => go(active - 1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-1 text-2xl text-slate-800 shadow hover:bg-white"
            >
              ‹
            </button>
            <button
              aria-label="Next image"
              onClick={() => go(active + 1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-1 text-2xl text-slate-800 shadow hover:bg-white"
            >
              ›
            </button>
            <span className="absolute right-4 top-4 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white">
              {active + 1} / {count}
            </span>
          </>
        )}
      </div>

      {/* Thumbnails (click to change main image) */}
      {count > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {Array.from({ length: count }).map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={`relative aspect-square overflow-hidden rounded-lg border-2 transition ${
                i === active ? "border-blue-800 ring-2 ring-blue-200" : "border-slate-200 opacity-70 hover:opacity-100"
              }`}
            >
              {hasImages ? (
                <CloudImage src={images[i]} alt="" fill sizes="120px" className="bg-white object-contain p-1" />
              ) : (
                <span
                  className={`flex h-full items-center justify-center bg-gradient-to-br text-3xl ${placeholderViews[i].bg}`}
                >
                  <span className={placeholderViews[i].rotate}>{icon}</span>
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
