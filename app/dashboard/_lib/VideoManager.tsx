"use client";

/* eslint-disable @next/next/no-img-element -- admin video thumbnails */

import { useEffect, useRef, useState } from "react";
import {
  isTikTokShortLink,
  MAX_VIDEO_MB,
  MAX_VIDEOS,
  parseVideoLink,
  videoKey,
  videoThumb,
  type ProductVideo,
} from "../../lib/videos";
import { api } from "./store";
import { inputCls } from "./ui";
import { uploadVideo } from "./upload";

const LABEL: Record<ProductVideo["kind"], string> = { upload: "Uploaded", youtube: "YouTube", tiktok: "TikTok" };

// Product videos: upload a clip (max 1 minute) and/or paste a YouTube or TikTok link.
// They are shown after the images in the product page gallery.
export default function VideoManager({
  value,
  onChange,
  onBusyChange,
}: {
  value: ProductVideo[];
  onChange: (videos: ProductVideo[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  // Latest list, so a finished upload doesn't overwrite a link added meanwhile.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const full = value.length >= MAX_VIDEOS;
  const busy = percent !== null || checking;

  const add = (v: ProductVideo) => {
    if (latest.current.some((x) => videoKey(x) === videoKey(v))) {
      setError("This video is already added.");
      return;
    }
    if (latest.current.length >= MAX_VIDEOS) {
      setError(`You can add up to ${MAX_VIDEOS} videos.`);
      return;
    }
    const next = [...latest.current, v];
    latest.current = next;
    onChange(next);
  };

  const upload = async (file: File) => {
    setError("");
    setPercent(0);
    onBusyChange?.(true);
    try {
      const url = await uploadVideo(file, setPercent);
      add({ kind: "upload", url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPercent(null);
      onBusyChange?.(false);
    }
  };

  const addLink = async (raw: string = link) => {
    const s = raw.trim();
    if (!s) return;
    setError("");
    const parsed = parseVideoLink(s);
    if (parsed) {
      add(parsed);
      setLink("");
      return;
    }
    if (isTikTokShortLink(s)) {
      setChecking(true);
      onBusyChange?.(true);
      try {
        add(await api<ProductVideo>("POST", "/api/admin/resolve-video", { url: s }));
        setLink("");
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setChecking(false);
        onBusyChange?.(false);
      }
      return;
    }
    setError("Only YouTube or TikTok video links are supported (e.g. youtube.com/watch?v=…, youtube.com/shorts/…, tiktok.com/@name/video/…).");
  };

  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));
  const move = (i: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {value.map((v, i) => {
            const thumb = videoThumb(v);
            return (
              <div key={videoKey(v)} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                {thumb ? (
                  <img src={thumb} alt="" className="h-full w-full object-cover opacity-90" />
                ) : (
                  <span className="flex h-full items-center justify-center text-3xl text-white">♪</span>
                )}
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 ps-0.5 text-white">▶</span>
                </span>
                <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">{LABEL[v.kind]}</span>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label="Remove video"
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-red-600 shadow hover:bg-white"
                >
                  ×
                </button>
                {value.length > 1 && (
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move left" className="rounded px-1.5 text-sm font-bold text-white disabled:opacity-30">←</button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === value.length - 1} aria-label="Move right" className="rounded px-1.5 text-sm font-bold text-white disabled:opacity-30">→</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {percent !== null && (
        <div className="rounded-lg border border-dashed border-blue-300 bg-blue-50 p-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-blue-100">
            <div className="h-full bg-blue-700 transition-all" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1.5 text-xs font-semibold text-blue-800">Uploading video… {percent}%</p>
        </div>
      )}

      {!full && (
        <>
          <div className="rounded-lg border-2 border-dashed border-slate-300 p-4 text-center">
            <input
              ref={fileRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,video/x-m4v"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
            >
              🎬 Upload video
            </button>
            <p className="mt-2 text-xs text-slate-500">MP4, MOV or WEBM · max 1 minute · max {MAX_VIDEO_MB} MB</p>
          </div>

          <div className="flex gap-2">
            <input
              className={inputCls}
              value={link}
              disabled={checking}
              onChange={(e) => setLink(e.target.value)}
              onPaste={(e) => {
                const text = e.clipboardData.getData("text").trim();
                if (/^https?:\/\//i.test(text)) {
                  e.preventDefault();
                  void addLink(text);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addLink();
                }
              }}
              placeholder="…or paste a YouTube / TikTok link — it is added automatically"
            />
            <button
              type="button"
              disabled={checking}
              onClick={() => void addLink()}
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {checking ? "Checking…" : "Add link"}
            </button>
          </div>
        </>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
