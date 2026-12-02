"use client";

/* eslint-disable @next/next/no-img-element -- video thumbnails from YouTube / Cloudinary */

import CloudImage from "./CloudImage";
import { useState } from "react";
import { useLang } from "../i18n/LangProvider";
import {
  tiktokEmbed,
  videoKey,
  videoPoster,
  videoSrc,
  videoThumb,
  youtubeEmbed,
  type ProductVideo,
} from "../lib/videos";
import { ChevronLeft, ChevronRight } from "./icons";

// Placeholder views used until real photos are added (each has its own background so switching is visible).
const placeholderViews = [
  { bg: "from-slate-50 to-brand-100", rotate: "" },
  { bg: "from-orange-50 to-amber-100", rotate: "-rotate-12" },
  { bg: "from-emerald-50 to-teal-100", rotate: "scale-x-[-1]" },
  { bg: "from-violet-50 to-indigo-100", rotate: "rotate-12" },
];

type Media =
  | { type: "image"; src: string }
  | { type: "placeholder"; index: number }
  | { type: "video"; video: ProductVideo; n: number };

// The player for one video. Only rendered once the visitor picks the video, so nothing
// is downloaded (and nothing plays) until then.
function VideoPlayer({ video, title }: { video: ProductVideo; title: string }) {
  if (video.kind === "upload") {
    return (
      <video
        src={videoSrc(video.url)}
        poster={videoPoster(video.url)}
        controls
        autoPlay
        playsInline
        preload="metadata"
        className="h-full w-full bg-black object-contain"
        aria-label={title}
      />
    );
  }
  const vertical = video.kind === "tiktok";
  return (
    <div className="flex h-full w-full items-center justify-center bg-black">
      <iframe
        src={video.kind === "youtube" ? youtubeEmbed(video.id) : tiktokEmbed(video.id)}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={vertical ? "aspect-[9/16] h-full max-w-full" : "aspect-video w-full"}
      />
    </div>
  );
}

export default function ProductGallery({
  name,
  icon,
  images,
  videos = [],
}: {
  name: string;
  icon: string;
  images: string[];
  videos?: ProductVideo[];
}) {
  const { t } = useLang();
  const [active, setActive] = useState(0);

  // Images (or placeholder views when there are none) first, then the videos.
  const media: Media[] = [
    ...(images.length > 0
      ? images.map((src): Media => ({ type: "image", src }))
      : placeholderViews.map((_, index): Media => ({ type: "placeholder", index }))),
    ...videos.map((video, i): Media => ({ type: "video", video, n: i + 1 })),
  ];
  const count = media.length;
  const current = media[Math.min(active, count - 1)];
  const imageNumber = (i: number) => i + 1;

  const go = (i: number) => setActive((i + count) % count);

  return (
    <div>
      {/* Main view */}
      <div className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200">
        {current.type === "image" && (
          <div className="absolute inset-0 bg-white">
            <CloudImage
              key={current.src}
              sizes="(max-width: 768px) 100vw, 50vw"
              src={current.src}
              alt={t.imageOf(name, imageNumber(active))}
              fill
              priority
              className="object-contain p-6 animate-[fadeIn_.3s_ease]"
            />
          </div>
        )}
        {current.type === "placeholder" && (
          <div
            key={current.index}
            className={`flex h-full items-center justify-center bg-gradient-to-br ${placeholderViews[current.index].bg} animate-[fadeIn_.3s_ease]`}
          >
            <span className={`text-[160px] transition ${placeholderViews[current.index].rotate}`}>{icon}</span>
            <span className="absolute bottom-4 start-4 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700">
              {t.views[current.index]}
            </span>
          </div>
        )}
        {current.type === "video" && (
          <div key={videoKey(current.video)} className="absolute inset-0">
            <VideoPlayer video={current.video} title={t.videoOf(name)} />
          </div>
        )}

        {count > 1 && (
          <>
            <button
              aria-label={t.prevImage}
              onClick={() => go(active - 1)}
              className="absolute start-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 shadow hover:bg-white"
            >
              <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
            </button>
            <button
              aria-label={t.nextImage}
              onClick={() => go(active + 1)}
              className="absolute end-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 shadow hover:bg-white"
            >
              <ChevronRight className="h-6 w-6 rtl:rotate-180" />
            </button>
            {current.type !== "video" && (
              <span dir="ltr" className="absolute end-4 top-4 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white">
                {active + 1} / {count}
              </span>
            )}
          </>
        )}
      </div>

      {/* Thumbnails (click to change the main view); videos have a ▶ */}
      {count > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {media.map((m, i) => {
            const selected = i === active;
            const thumb = m.type === "video" ? videoThumb(m.video) : undefined;
            return (
              <button
                key={m.type === "image" ? m.src : m.type === "video" ? videoKey(m.video) : `p${m.index}`}
                onClick={() => setActive(i)}
                aria-label={m.type === "video" ? t.playVideo(m.n) : t.showImage(i + 1)}
                aria-current={selected}
                className={`relative aspect-square overflow-hidden rounded-lg border-2 transition ${
                  selected ? "border-brand-800 ring-2 ring-brand-200" : "border-slate-200 opacity-70 hover:opacity-100"
                }`}
              >
                {m.type === "image" && <CloudImage src={m.src} alt="" fill sizes="120px" className="bg-white object-contain p-1" />}
                {m.type === "placeholder" && (
                  <span className={`flex h-full items-center justify-center bg-gradient-to-br text-3xl ${placeholderViews[m.index].bg}`}>
                    <span className={placeholderViews[m.index].rotate}>{icon}</span>
                  </span>
                )}
                {m.type === "video" && (
                  <>
                    {thumb ? (
                      <img src={thumb} alt="" loading="lazy" className="h-full w-full bg-slate-900 object-cover" />
                    ) : (
                      // TikTok: no public thumbnail
                      <span className="flex h-full w-full flex-col items-center justify-center bg-slate-900 text-[10px] font-bold text-white">
                        <span className="text-xl">♪</span>TikTok
                      </span>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-sm text-slate-900 shadow">
                        <span className="ms-0.5">▶</span>
                      </span>
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
