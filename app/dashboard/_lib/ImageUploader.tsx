"use client";

/* eslint-disable @next/next/no-img-element -- admin previews of uploaded / pasted images */

import { useRef, useState } from "react";
import { cloudinaryUrl } from "../../lib/images";
import { isValidImageLink, MAX_UPLOAD_MB, uploadImage } from "./upload";
import { inputCls } from "./ui";

type Uploading = { id: string; name: string; percent: number };

// Images for a product or banner: upload from the computer (or phone) and/or paste a link.
// The first image is the main one. Only the image links are saved in the database.
export default function ImageUploader({
  value,
  onChange,
  folder,
  max = 8,
  onBusyChange,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  folder: "products" | "banners";
  max?: number;
  onBusyChange?: (busy: boolean) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [link, setLink] = useState("");
  const [dragOver, setDragOver] = useState(false);
  // Latest list, so parallel uploads don't overwrite each other's results.
  const latest = useRef(value);
  latest.current = value;

  const room = max - value.length - uploading.length;

  const addUrls = (urls: string[]) => {
    const next = [...latest.current, ...urls.filter((u) => !latest.current.includes(u))].slice(0, max);
    latest.current = next;
    onChange(next);
  };

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (list.length === 0) {
      setErrors([`You can add up to ${max} image${max > 1 ? "s" : ""}.`]);
      return;
    }
    setErrors([]);
    const jobs = list.map((f) => ({ id: `${Date.now()}-${Math.random()}`, name: f.name, percent: 0, file: f }));
    setUploading((u) => [...u, ...jobs.map(({ id, name, percent }) => ({ id, name, percent }))]);
    onBusyChange?.(true);

    await Promise.all(
      jobs.map(async (j) => {
        try {
          const url = await uploadImage(j.file, folder, (p) =>
            setUploading((u) => u.map((x) => (x.id === j.id ? { ...x, percent: p } : x))),
          );
          addUrls([url]);
        } catch (e) {
          setErrors((er) => [...er, (e as Error).message]);
        } finally {
          setUploading((u) => {
            const rest = u.filter((x) => x.id !== j.id);
            if (rest.length === 0) onBusyChange?.(false);
            return rest;
          });
        }
      }),
    );
  };

  // Adds a pasted/typed link to the images. Runs on paste, on Enter, on "Add link",
  // and when the field loses focus (e.g. the admin clicks Save right after pasting).
  const addLink = (raw: string = link) => {
    let s = raw.trim();
    if (!s) return;
    if (s.startsWith("http://")) s = "https://" + s.slice(7); // browsers block http images on https sites
    if (!isValidImageLink(s)) {
      setErrors(["Link must start with https:// (or / for a file in the public folder)"]);
      return;
    }
    if (latest.current.includes(s)) {
      setLink("");
      return;
    }
    if (max - latest.current.length - uploading.length <= 0) {
      setErrors([`You can add up to ${max} image${max > 1 ? "s" : ""}.`]);
      return;
    }
    setErrors([]);
    addUrls([s]);
    setLink("");
  };

  const [broken, setBroken] = useState<string[]>([]);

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
      {/* Thumbnails */}
      {(value.length > 0 || uploading.length > 0) && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {value.map((src, i) => (
            <div key={src} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <img
                src={cloudinaryUrl(src, 300)}
                alt=""
                className="h-full w-full object-contain"
                onError={() => setBroken((b) => (b.includes(src) ? b : [...b, src]))}
                onLoad={() => setBroken((b) => b.filter((x) => x !== src))}
              />
              {broken.includes(src) && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-50/95 p-2 text-center text-[11px] font-semibold text-red-700">
                  ⚠ Image not loading
                  <span className="font-normal">Use a direct image link (ends in .jpg/.png/.webp)</span>
                </span>
              )}
              {i === 0 && max > 1 && (
                <span className="absolute left-1.5 top-1.5 rounded bg-blue-800 px-1.5 py-0.5 text-[10px] font-bold text-white">MAIN</span>
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="Remove image"
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-red-600 shadow hover:bg-white"
              >
                ×
              </button>
              {max > 1 && value.length > 1 && (
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-4 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move left" className="rounded px-1.5 text-sm font-bold text-white disabled:opacity-30">←</button>
                  {i !== 0 && (
                    <button type="button" onClick={() => move(i, 0)} className="rounded px-1.5 text-[10px] font-bold text-white">Set main</button>
                  )}
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === value.length - 1} aria-label="Move right" className="rounded px-1.5 text-sm font-bold text-white disabled:opacity-30">→</button>
                </div>
              )}
            </div>
          ))}
          {uploading.map((u) => (
            <div key={u.id} className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-blue-300 bg-blue-50 p-2 text-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                <div className="h-full bg-blue-700 transition-all" style={{ width: `${u.percent}%` }} />
              </div>
              <p className="mt-2 text-xs font-semibold text-blue-800">{u.percent}%</p>
              <p className="w-full truncate text-[10px] text-slate-500">{u.name}</p>
            </div>
          ))}
        </div>
      )}

      {/* Upload area */}
      {room > 0 && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-lg border-2 border-dashed p-4 text-center transition ${
            dragOver ? "border-blue-700 bg-blue-50" : "border-slate-300"
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple={max > 1}
            hidden
            onChange={(e) => {
              if (e.target.files?.length) void handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
          >
            📷 Upload {max > 1 ? "images" : "image"}
          </button>
          <p className="mt-2 text-xs text-slate-500">
            or drag &amp; drop here · JPG, PNG, WEBP · max {MAX_UPLOAD_MB} MB
            {max > 1 && ` · up to ${max} images`}
          </p>
        </div>
      )}

      {/* Paste a link */}
      {room > 0 && (
        <div className="flex gap-2">
          <input
            className={inputCls}
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onPaste={(e) => {
              // Pasting a full link adds it right away.
              const text = e.clipboardData.getData("text").trim();
              if (/^https?:\/\//i.test(text)) {
                e.preventDefault();
                addLink(text);
              }
            }}
            onBlur={() => addLink()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
            placeholder="…or paste an image link (https://...) — it is added automatically"
          />
          <button
            type="button"
            onClick={() => addLink()}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Add link
          </button>
        </div>
      )}

      {errors.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
