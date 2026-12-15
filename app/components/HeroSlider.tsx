"use client";

/* eslint-disable @next/next/no-img-element -- banner images are admin-provided paths/URLs */

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "../i18n/LangProvider";
import { ChevronLeft, ChevronRight } from "./icons";
import { cloudinaryUrl } from "../lib/images";
import type { Banner } from "../lib/types";
import { bannerStyle } from "../lib/banner";

// Banner slider. `slides` are already in the page language (see localizeBanners).
export default function HeroSlider({ slides }: { slides: Banner[] }) {
  const { t, lp, rtl } = useLang();
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(timer);
  }, [count]);

  if (count === 0) return null;
  const current = index % count;
  const arrow =
    "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/20 p-2 text-white hover:bg-white/40 sm:block";

  return (
    <div className="mx-auto max-w-7xl pt-3 sm:px-4 sm:pt-4">
      <section className="relative overflow-hidden sm:rounded-2xl">
        <div
          className="flex transition-transform duration-700 ease-out"
          // Right-to-left: slides run from right to left, so move the other way.
          style={{ transform: `translateX(${rtl ? "" : "-"}${current * 100}%)` }}
        >
          {slides.map((s, i) => {
            if (s.imageOnly) {
              // Image only: no text, button, icon or colour. The whole image is the link, if one is set.
              return (
                // Shown at the image's own shape (nothing cropped), sharp on large/retina screens.
                <div key={s.id} aria-hidden={i !== current} className="relative flex w-full shrink-0 items-center bg-slate-100">
                  {s.image ? (
                    <img src={cloudinaryUrl(s.image, 2560, 90)} alt={s.title} className="block h-auto w-full" />
                  ) : (
                    <div className="min-h-[320px] md:min-h-[420px]" />
                  )}
                  {s.href && (
                    <Link href={lp(s.href)} tabIndex={i === current ? 0 : -1} className="absolute inset-0">
                      <span className="sr-only">{s.title || s.cta || s.href}</span>
                    </Link>
                  )}
                </div>
              );
            }
            const look = bannerStyle(s);
            return (
            <div
              key={s.id}
              aria-hidden={i !== current}
              className={`relative flex min-h-[320px] w-full shrink-0 items-center ${look.box} md:min-h-[420px]`}
            >
              {s.image && <img src={cloudinaryUrl(s.image, 1920)} alt="" className={`absolute inset-0 h-full w-full object-cover ${look.image}`} />}
              <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between gap-8 px-6 py-12 sm:px-16">
                <div className={`max-w-xl text-white ${look.text}`}>
                  <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-orange-300">{t.brandLine}</p>
                  {i === 0 ? (
                    <h1 className="text-3xl font-extrabold leading-tight md:text-5xl">{s.title}</h1>
                  ) : (
                    <h2 className="text-3xl font-extrabold leading-tight md:text-5xl">{s.title}</h2>
                  )}
                  {s.subtitle && <p className="mt-4 text-base text-brand-100 md:text-lg">{s.subtitle}</p>}
                  {s.cta && s.href && (
                    <Link
                      href={lp(s.href)}
                      tabIndex={i === current ? 0 : -1}
                      className="mt-8 inline-block rounded-full bg-orange-500 px-8 py-3 font-semibold text-white shadow-lg hover:bg-orange-600"
                    >
                      {s.cta}
                    </Link>
                  )}
                </div>
                <div className="hidden text-[160px] drop-shadow-2xl md:block">{s.icon}</div>
              </div>
            </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button
              aria-label={t.prevSlide}
              onClick={() => setIndex((current - 1 + count) % count)}
              className={`${arrow} start-3`}
            >
              <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
            </button>
            <button
              aria-label={t.nextSlide}
              onClick={() => setIndex((current + 1) % count)}
              className={`${arrow} end-3`}
            >
              <ChevronRight className="h-6 w-6 rtl:rotate-180" />
            </button>

            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  aria-label={t.goToSlide(i + 1)}
                  onClick={() => setIndex(i)}
                  className={`h-2.5 rounded-full transition-all ${i === current ? "w-8 bg-orange-400" : "w-2.5 bg-white/60"}`}
                />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
