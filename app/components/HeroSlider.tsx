"use client";

/* eslint-disable @next/next/no-img-element -- banner images are admin-provided paths/URLs */

import Link from "next/link";
import { useEffect, useState } from "react";
import { cloudinaryUrl } from "../lib/images";
import type { Banner } from "../lib/types";

export default function HeroSlider({ slides }: { slides: Banner[] }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [count]);

  if (count === 0) return null;
  const current = index % count;

  return (
    <section className="relative overflow-hidden">
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            aria-hidden={i !== current}
            className={`relative flex min-h-[320px] w-full shrink-0 items-center bg-gradient-to-r ${s.bg} md:min-h-[460px]`}
          >
            {s.image && <img src={cloudinaryUrl(s.image, 1920)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
            <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between gap-8 px-6 py-12">
              <div className="max-w-xl text-white">
                <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-orange-300">
                  ShopeeFast Print Solutions
                </p>
                {i === 0 ? (
                  <h1 className="text-3xl font-extrabold leading-tight md:text-5xl">{s.title}</h1>
                ) : (
                  <h2 className="text-3xl font-extrabold leading-tight md:text-5xl">{s.title}</h2>
                )}
                {s.subtitle && <p className="mt-4 text-base text-blue-100 md:text-lg">{s.subtitle}</p>}
                {s.cta && s.href && (
                  <Link
                    href={s.href}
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
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            aria-label="Previous slide"
            onClick={() => setIndex((current - 1 + count) % count)}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-3 py-1 text-2xl text-white hover:bg-white/40"
          >
            ‹
          </button>
          <button
            aria-label="Next slide"
            onClick={() => setIndex((current + 1) % count)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-3 py-1 text-2xl text-white hover:bg-white/40"
          >
            ›
          </button>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2.5 rounded-full transition-all ${i === current ? "w-8 bg-orange-400" : "w-2.5 bg-white/60"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
