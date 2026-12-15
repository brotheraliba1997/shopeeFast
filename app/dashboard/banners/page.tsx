"use client";

/* eslint-disable @next/next/no-img-element -- admin preview of arbitrary image paths */

import { useState } from "react";
import { bannerStyle } from "../../lib/banner";
import { cloudinaryUrl } from "../../lib/images";
import ImageUploader from "../_lib/ImageUploader";
import { BANNER_BACKGROUNDS, useStore, type Banner } from "../_lib/store";
import { btn, Card, ConfirmDialog, EmptyState, Field, inputCls, PageHeader } from "../_lib/ui";

const emptyBanner = (): Banner => ({
  id: "",
  title: "",
  subtitle: "",
  cta: "Shop Now",
  href: "/collections/customized-gifts-products",
  bg: BANNER_BACKGROUNDS[0].value,
  icon: "🎁",
  image: "",
  active: true,
  // New banners start as image only; text, button, icon and colour are added with a checkbox.
  imageOnly: true,
});

// Same look as the home page hero slide
function BannerPreview({ b, small }: { b: Banner; small?: boolean }) {
  if (b.imageOnly) {
    return (
      // Full preview shows the whole image at its own shape, like the home page; list thumbnails are cropped.
      <div className={`relative overflow-hidden rounded-xl bg-slate-100 ${small ? "h-24" : b.image ? "" : "min-h-[220px]"}`}>
        {b.image ? (
          <img
            src={cloudinaryUrl(b.image, small ? 600 : 1200, small ? undefined : 90)}
            alt=""
            className={small ? "absolute inset-0 h-full w-full object-cover" : "block h-auto w-full"}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">Upload an image</span>
        )}
      </div>
    );
  }
  const look = bannerStyle(b);
  return (
    <div className={`relative flex items-center overflow-hidden rounded-xl ${look.box} ${small ? "h-24" : "min-h-[220px]"}`}>
      {b.image && <img src={cloudinaryUrl(b.image, small ? 600 : 1200)} alt="" className={`absolute inset-0 h-full w-full object-cover ${look.image}`} />}
      <div className={`relative flex w-full items-center justify-between gap-4 ${small ? "px-4" : "px-8 py-8"}`}>
        <div className={`min-w-0 text-white ${look.text}`}>
          {!small && (
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-orange-300">ShopeeFast Print Solutions</p>
          )}
          <p className={`truncate font-extrabold leading-tight ${small ? "text-base" : "text-2xl md:text-3xl"}`}>
            {b.title || "Banner title"}
          </p>
          <p className={`mt-1 text-blue-100 ${small ? "truncate text-xs" : "text-sm"}`}>{b.subtitle || "Banner subtitle"}</p>
          {!small && b.cta && (
            <span className="mt-5 inline-block rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white">{b.cta}</span>
          )}
        </div>
        <span className={small ? "text-4xl" : "hidden text-8xl sm:block"}>{b.icon}</span>
      </div>
    </div>
  );
}

export default function BannersPage() {
  const { banners, collections, saveBanner, deleteBanner, moveBanner } = useStore();

  const [form, setForm] = useState<Banner>(emptyBanner);
  const [errors, setErrors] = useState<{ title?: string; href?: string; image?: string }>({});
  const [toDelete, setToDelete] = useState<Banner | null>(null);
  const [toast, setToast] = useState("");
  const [uploading, setUploading] = useState(false);

  const isEdit = form.id !== "";
  const set = <K extends keyof Banner>(k: K, v: Banner[K]) => setForm((f) => ({ ...f, [k]: v }));
  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };
  const reset = () => {
    setForm(emptyBanner());
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const errs: typeof errors = {};
    if (form.imageOnly) {
      if (!form.image?.trim()) errs.image = "Upload an image for an image-only banner";
    } else {
      if (!form.title.trim()) errs.title = "Title is required";
      if (form.cta.trim() && !form.href.trim()) errs.href = "Add a link for the button";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    saveBanner({
      ...form,
      id: form.id || `b${Date.now()}`,
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      cta: form.cta.trim(),
      href: form.href.trim(),
      image: form.image?.trim() || undefined,
      titleUr: form.titleUr?.trim() || undefined,
      subtitleUr: form.subtitleUr?.trim() || undefined,
      ctaUr: form.ctaUr?.trim() || undefined,
      imageOnly: form.imageOnly || undefined,
    });
    flash(isEdit ? "Banner updated" : "Banner added");
    reset();
  };

  const linkOptions = [
    { label: "All Products", href: "/collections/customized-gifts-products" },
    ...collections.map((c) => ({ label: c.name, href: `/collections/${c.slug}` })),
    { label: "Contact section", href: "#contact" },
  ];

  return (
    <>
      <PageHeader
        title="Banners"
        subtitle="Manage the home page hero slider. Banners show in the order listed."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
        {/* Form + live preview */}
        <Card className="order-first p-5 xl:order-last">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">{isEdit ? "Edit Banner" : "Add New Banner"}</h2>
            {isEdit && (
              <button onClick={reset} className="text-sm font-semibold text-slate-500 hover:text-slate-800">
                + New instead
              </button>
            )}
          </div>

          <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Live preview</p>
          <BannerPreview b={form} />

          <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Banner image{form.imageOnly ? " *" : " (optional)"}</span>
              <p className="mb-2 text-xs text-slate-500">Wide images (e.g. 1600×600) look best.</p>
              <ImageUploader
                folder="banners"
                max={1}
                value={form.image ? [form.image] : []}
                onChange={(urls) => set("image", urls[0] ?? "")}
                onBusyChange={setUploading}
              />
              {errors.image && <p className="mt-1 text-xs font-semibold text-red-600">{errors.image}</p>}
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/60 p-3 text-sm text-slate-700 sm:col-span-2">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-800" checked={!form.imageOnly} onChange={(e) => set("imageOnly", !e.target.checked)} />
              <span>
                <b>Add text, button, icon and colour</b>
                <span className="block text-xs text-slate-500">Leave unticked to show only the image, with nothing on it.</span>
              </span>
            </label>

            {form.imageOnly && (
              <>
                <Field label="Open this page when the banner is clicked">
                  <select className={inputCls} value={form.href === "" ? "__none" : linkOptions.some((o) => o.href === form.href) ? form.href : "__custom"} onChange={(e) => {
                    const v = e.target.value;
                    // "/" starts a custom URL (any value not in the list shows the Custom URL box)
                    set("href", v === "__none" ? "" : v === "__custom" ? "/" : v);
                  }}>
                    <option value="__none">No link</option>
                    {linkOptions.map((o) => (
                      <option key={o.href} value={o.href}>{o.label}</option>
                    ))}
                    <option value="__custom">Custom URL...</option>
                  </select>
                </Field>
                {form.href !== "" && !linkOptions.some((o) => o.href === form.href) && (
                  <Field label="Custom URL">
                    <input className={inputCls} value={form.href} onChange={(e) => set("href", e.target.value)} placeholder="/products/mat-mug" />
                  </Field>
                )}
              </>
            )}

            {!form.imageOnly && (
              <>
            <div className="sm:col-span-2">
              <Field label="Title *" error={errors.title}>
                <input className={inputCls} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Corporate Gift Boxes" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Subtitle">
                <textarea rows={2} className={inputCls} value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="Short line under the title" />
              </Field>
            </div>
            <Field label="Button text" hint="Leave empty for no button">
              <input className={inputCls} value={form.cta} onChange={(e) => set("cta", e.target.value)} />
            </Field>
            <Field label="Button link" error={errors.href}>
              <select className={inputCls} value={linkOptions.some((o) => o.href === form.href) ? form.href : "__custom"} onChange={(e) => set("href", e.target.value === "__custom" ? "" : e.target.value)}>
                {linkOptions.map((o) => (
                  <option key={o.href} value={o.href}>{o.label}</option>
                ))}
                <option value="__custom">Custom URL...</option>
              </select>
            </Field>
            {!linkOptions.some((o) => o.href === form.href) && (
              <div className="sm:col-span-2">
                <Field label="Custom URL">
                  <input className={inputCls} value={form.href} onChange={(e) => set("href", e.target.value)} placeholder="/products/mat-mug" />
                </Field>
              </div>
            )}

            <div className="sm:col-span-2">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Background colour</span>
              <p className="mb-2 text-xs text-slate-500">Choose &ldquo;No colour&rdquo; to show the uploaded image as it is, without any colour over it.</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                <button
                  type="button"
                  title="No colour (transparent)"
                  onClick={() => set("bg", "")}
                  className={`flex h-10 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#fff_0%_50%)] bg-[length:12px_12px] text-xs font-semibold text-slate-700 ${form.bg === "" ? "ring-2 ring-orange-500 ring-offset-2" : ""}`}
                >
                  <span className="rounded bg-white/90 px-1.5 py-0.5">No colour</span>
                </button>
                {BANNER_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.value}
                    type="button"
                    title={bg.label}
                    onClick={() => set("bg", bg.value)}
                    className={`h-10 rounded-lg bg-gradient-to-r ${bg.value} ${form.bg === bg.value ? "ring-2 ring-orange-500 ring-offset-2" : ""}`}
                  >
                    <span className="sr-only">{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <Field label="Icon">
              <input className={inputCls} maxLength={4} value={form.icon} onChange={(e) => set("icon", e.target.value)} />
            </Field>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 sm:col-span-2">
              <p className="mb-2 text-sm font-semibold text-slate-700">
                اردو (Urdu) <span className="font-normal text-slate-500">— optional. Shown on the Urdu website; if empty, English is shown.</span>
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title (Urdu)">
                  <input dir="rtl" lang="ur" className={inputCls} value={form.titleUr ?? ""} onChange={(e) => set("titleUr", e.target.value)} placeholder="مثلاً: کارپوریٹ گفٹ باکسز" />
                </Field>
                <Field label="Button text (Urdu)">
                  <input dir="rtl" lang="ur" className={inputCls} value={form.ctaUr ?? ""} onChange={(e) => set("ctaUr", e.target.value)} placeholder="مثلاً: ابھی خریدیں" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Subtitle (Urdu)">
                    <textarea dir="rtl" lang="ur" rows={2} className={inputCls} value={form.subtitleUr ?? ""} onChange={(e) => set("subtitleUr", e.target.value)} />
                  </Field>
                </div>
              </div>
            </div>
              </>
            )}

            <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
              <input type="checkbox" className="h-4 w-4 accent-blue-800" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
              Show this banner on the home page
            </label>

            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={uploading} className={`${btn.primary} flex-1`}>
                {uploading ? "Uploading image..." : isEdit ? "Save Changes" : "Add Banner"}
              </button>
              {isEdit && <button type="button" onClick={reset} className={btn.secondary}>Cancel</button>}
            </div>
          </form>
        </Card>

        {/* List */}
        <div className="space-y-3">
          {banners.length === 0 ? (
            <Card><EmptyState icon="🖼️" text="No banners yet. Add one with the form." /></Card>
          ) : (
            banners.map((b, i) => (
              <Card key={b.id} className={`p-3 ${form.id === b.id ? "ring-2 ring-blue-700" : ""}`}>
                <div className={b.active ? "" : "opacity-50"}>
                  <BannerPreview b={b} small />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-slate-500">#{i + 1}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${b.active ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-500"}`}>
                    {b.active ? "Active" : "Hidden"}
                  </span>
                  <span className="truncate text-xs text-slate-400">→ {b.href || "no link"}</span>
                  <div className="ml-auto flex items-center">
                    <button aria-label="Move up" disabled={i === 0} onClick={() => moveBanner(b.id, -1)} className={`${btn.icon} text-slate-600 disabled:opacity-30`}>↑</button>
                    <button aria-label="Move down" disabled={i === banners.length - 1} onClick={() => moveBanner(b.id, 1)} className={`${btn.icon} text-slate-600 disabled:opacity-30`}>↓</button>
                    <button onClick={() => saveBanner({ ...b, active: !b.active })} className={`${btn.icon} text-slate-600`}>
                      {b.active ? "Hide" : "Show"}
                    </button>
                    <button
                      onClick={() => {
                        setForm({ ...b, image: b.image ?? "" });
                        setErrors({});
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`${btn.icon} text-blue-800`}
                    >
                      Edit
                    </button>
                    <button onClick={() => setToDelete(b)} className={`${btn.icon} text-red-600`}>Delete</button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete banner?"
        message={<>Delete the banner <b>{toDelete?.title}</b>? This cannot be undone.</>}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            deleteBanner(toDelete.id);
            if (form.id === toDelete.id) reset();
          }
          setToDelete(null);
          flash("Banner deleted");
        }}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[110] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          ✓ {toast}
        </div>
      )}
    </>
  );
}
