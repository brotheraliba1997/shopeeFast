"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { Collection } from "../../data/catalog";
import { cloudinaryUrl } from "../../lib/images";
import ImageUploader from "../_lib/ImageUploader";
import { slugify, useStore } from "../_lib/store";
import { btn, Card, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader } from "../_lib/ui";

const emptyForm: Collection = { slug: "", name: "", icon: "🗂️", description: "" };

function CollectionsPageInner() {
  const { collections, products, saveCollection, deleteCollection } = useStore();
  const params = useSearchParams();

  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Collection>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
  const [toDelete, setToDelete] = useState<Collection | null>(null);
  const [toast, setToast] = useState("");
  const [uploading, setUploading] = useState(false);
  const [openedFromQuery, setOpenedFromQuery] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };
  const count = (slug: string) => products.filter((p) => p.collections.includes(slug)).length;

  const openNew = () => {
    setForm(emptyForm);
    setSlugTouched(false);
    setErrors({});
    setEditing("");
  };
  const openEdit = (c: Collection) => {
    setForm(c);
    setSlugTouched(true);
    setErrors({});
    setEditing(c.slug);
  };
  const close = () => setEditing(null);

  if (!openedFromQuery && params.get("new") === "1") {
    setOpenedFromQuery(true);
    openNew();
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const errs: typeof errors = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.slug) errs.slug = "URL is required";
    else if (collections.some((c) => c.slug === form.slug && c.slug !== editing)) errs.slug = "This URL is already used";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    saveCollection(
      {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        images: form.images?.length ? form.images : undefined,
      },
      editing || undefined,
    );
    flash(editing ? "Collection updated" : "Collection added");
    close();
  };

  return (
    <>
      <PageHeader
        title="Collections"
        subtitle="Group your products into categories."
        action={<button className={btn.primary} onClick={openNew}>+ Add Collection</button>}
      />

      {collections.length === 0 ? (
        <Card><EmptyState icon="🗂️" text="No collections yet." /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((c) => (
            <Card key={c.slug} className="flex flex-col p-5">
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-50 text-3xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                  {c.images?.[0] ? <img src={cloudinaryUrl(c.images[0], 120)} alt="" className="h-full w-full object-cover" /> : c.icon}
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900">{c.name}</h3>
                  <p className="truncate text-xs text-slate-400">/collections/{c.slug}</p>
                  <p className="mt-1 text-xs font-semibold text-blue-800">{count(c.slug)} products</p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-slate-600">{c.description || "No description."}</p>
              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <a href={`/collections/${c.slug}`} target="_blank" className={`${btn.icon} text-slate-600`}>View</a>
                <button onClick={() => openEdit(c)} className={`${btn.icon} text-blue-800`}>Edit</button>
                <button onClick={() => setToDelete(c)} className={`${btn.icon} ml-auto text-red-600`}>Delete</button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing ? "Edit Collection" : "Add Collection"}
        onClose={close}
        footer={
          <>
            <button className={btn.secondary} onClick={close}>Cancel</button>
            <button className={btn.primary} type="submit" form="collection-form" disabled={uploading}>
              {uploading ? "Uploading images..." : editing ? "Save Changes" : "Add Collection"}
            </button>
          </>
        }
      >
        <form id="collection-form" onSubmit={submit} className="space-y-4">
          <Field label="Name *" error={errors.name}>
            <input
              className={inputCls}
              autoFocus
              value={form.name}
              onChange={(e) =>
                setForm((f) => ({ ...f, name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) }))
              }
            />
          </Field>
          <Field label="URL (slug) *" error={errors.slug} hint={`Page: /collections/${form.slug || "..."}`}>
            <input
              className={inputCls}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
              }}
            />
          </Field>
          <Field label="Icon">
            <input className={inputCls} maxLength={4} value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} />
          </Field>
          <Field label="Description">
            <textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </Field>
          <div>
            <span className="mb-1 block text-sm font-semibold text-slate-700">Images (optional)</span>
            <p className="mb-2 text-xs text-slate-500">
              1st = image on the home page tile, 2nd = image shown on hover. If empty, the icon is shown.
            </p>
            <ImageUploader
              folder="products"
              max={2}
              value={form.images ?? []}
              onChange={(images) => setForm((f) => ({ ...f, images }))}
              onBusyChange={setUploading}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete collection?"
        message={
          <>
            Delete <b>{toDelete?.name}</b>?
            {toDelete && count(toDelete.slug) > 0 && (
              <> Its {count(toDelete.slug)} product(s) will stay, but will no longer belong to this collection.</>
            )}
          </>
        }
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteCollection(toDelete.slug);
          setToDelete(null);
          flash("Collection deleted");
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

export default function CollectionsPage() {
  return (
    <Suspense>
      <CollectionsPageInner />
    </Suspense>
  );
}
