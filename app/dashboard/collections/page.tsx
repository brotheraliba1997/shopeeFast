"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ALL_PRODUCTS_SLUG, NAV_LIMIT, type Collection } from "../../data/catalog";
import { cloudinaryUrl } from "../../lib/images";
import ImageUploader from "../_lib/ImageUploader";
import { slugify, useStore } from "../_lib/store";
import { btn, Card, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader } from "../_lib/ui";

const emptyForm: Collection = { slug: "", name: "", icon: "🗂️", description: "" };

// Unsaved "Add Collection" draft. Kept only in the page's memory (not the database, not the
// browser's storage): it survives closing the modal or moving between dashboard pages,
// and is gone after a page refresh, or once the collection is added.
type Draft = { form: Collection; slugTouched: boolean };
let newCollectionDraft: Draft | null = null;

const isBlank = (f: Collection) =>
  !f.name.trim() && !f.slug.trim() && !f.description.trim() && !f.images?.length && !f.nameUr?.trim() && !f.descriptionUr?.trim();

function CollectionsPageInner() {
  const { collections, products, saveCollection, deleteCollection, reorderCollections } = useStore();
  const params = useSearchParams();

  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Collection>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
  const [toDelete, setToDelete] = useState<Collection | null>(null);
  const [toast, setToast] = useState("");
  const [uploading, setUploading] = useState(false);
  const [openedFromQuery, setOpenedFromQuery] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // While adding a new collection, remember the form as it is typed (see newCollectionDraft).
  useEffect(() => {
    if (editing === "") newCollectionDraft = isBlank(form) ? null : { form, slugTouched };
  }, [editing, form, slugTouched]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };
  const count = (slug: string) => products.filter((p) => p.collections.includes(slug)).length;

  // Drag & drop ordering
  const [dragSlug, setDragSlug] = useState<string | null>(null);
  const [overSlug, setOverSlug] = useState<string | null>(null);
  const move = async (slug: string, to: number) => {
    const from = collections.findIndex((c) => c.slug === slug);
    if (from < 0 || to < 0 || to >= collections.length || from === to) return;
    const slugs = collections.map((c) => c.slug);
    slugs.splice(to, 0, ...slugs.splice(from, 1));
    if (await reorderCollections(slugs)) flash("Order saved — the store now shows this order");
  };
  // Position in the store menu (the "all products" collection is not in the menu).
  const menuSpot = (slug: string) => {
    if (slug === ALL_PRODUCTS_SLUG) return null;
    return collections.filter((c) => c.slug !== ALL_PRODUCTS_SLUG).findIndex((c) => c.slug === slug);
  };

  const openNew = () => {
    // Bring back what was typed before the modal was closed, if anything.
    const draft = newCollectionDraft;
    setForm(draft ? draft.form : emptyForm);
    setSlugTouched(draft ? draft.slugTouched : false);
    setDraftRestored(draft !== null);
    setErrors({});
    setEditing("");
  };
  const clearDraft = () => {
    newCollectionDraft = null;
    setForm(emptyForm);
    setSlugTouched(false);
    setDraftRestored(false);
    setErrors({});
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

    const isNew = editing === "";
    const draft: Draft = { form, slugTouched };
    void saveCollection(
      {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        images: form.images?.length ? form.images : undefined,
        nameUr: form.nameUr?.trim() || undefined,
        descriptionUr: form.descriptionUr?.trim() || undefined,
      },
      editing || undefined,
    ).then((ok) => {
      // Saving failed (e.g. no internet): keep what was typed, unless a new draft was started since.
      if (!ok && isNew && newCollectionDraft === null) newCollectionDraft = draft;
    });
    flash(editing ? "Collection updated" : "Collection added");
    if (isNew) newCollectionDraft = null; // added: the next "Add Collection" starts empty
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
        <>
          <p className="mb-3 rounded-lg border border-blue-100 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
            <b>Drag the cards</b> (or use ◀ ▶) to change the order. The store menu and home page follow this order:
            the first {NAV_LIMIT} are shown in the menu, the rest go under <b>More</b>.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {collections.map((c, i) => {
              const spot = menuSpot(c.slug);
              return (
                <div
                  key={c.slug}
                  draggable
                  onDragStart={(e) => {
                    setDragSlug(c.slug);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", c.slug);
                  }}
                  onDragOver={(e) => {
                    if (!dragSlug) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (overSlug !== c.slug) setOverSlug(c.slug);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragSlug) move(dragSlug, i);
                    setDragSlug(null);
                    setOverSlug(null);
                  }}
                  onDragEnd={() => {
                    setDragSlug(null);
                    setOverSlug(null);
                  }}
                  className={`cursor-grab rounded-xl transition active:cursor-grabbing ${
                    dragSlug === c.slug ? "opacity-40" : ""
                  } ${overSlug === c.slug && dragSlug !== c.slug ? "ring-2 ring-blue-500 ring-offset-2" : ""}`}
                >
                  <Card className="flex h-full flex-col p-5">
                    <div className="mb-3 flex items-center gap-2 text-xs">
                      <span className="select-none text-lg leading-none text-slate-400" aria-hidden>⠿</span>
                      <span className="font-bold text-slate-500">#{i + 1}</span>
                      {spot === null ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-500">All products page</span>
                      ) : spot < NAV_LIMIT ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">In menu</span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">Under “More”</span>
                      )}
                      <span className="ml-auto flex gap-1">
                        <button
                          type="button"
                          aria-label={`Move ${c.name} earlier`}
                          disabled={i === 0}
                          onClick={() => move(c.slug, i - 1)}
                          className="rounded border border-slate-200 px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${c.name} later`}
                          disabled={i === collections.length - 1}
                          onClick={() => move(c.slug, i + 1)}
                          className="rounded border border-slate-200 px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        >
                          ▶
                        </button>
                      </span>
                    </div>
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
                </div>
              );
            })}
          </div>
        </>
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
        {editing === "" && draftRestored && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span>Your unsaved collection details were brought back. They are not saved until you click &ldquo;Add Collection&rdquo;.</span>
            <button type="button" onClick={clearDraft} className="font-semibold text-amber-900 underline hover:text-amber-700">
              Clear form
            </button>
          </div>
        )}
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
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
            <p className="mb-2 text-sm font-semibold text-slate-700">
              اردو (Urdu) <span className="font-normal text-slate-500">— optional. Shown on the Urdu website; if empty, English is shown.</span>
            </p>
            <div className="grid gap-3">
              <Field label="Name (Urdu)">
                <input dir="rtl" lang="ur" className={inputCls} value={form.nameUr ?? ""} onChange={(e) => setForm((f) => ({ ...f, nameUr: e.target.value }))} placeholder="مثلاً: کی چینز" />
              </Field>
              <Field label="Description (Urdu)">
                <textarea dir="rtl" lang="ur" rows={2} className={inputCls} value={form.descriptionUr ?? ""} onChange={(e) => setForm((f) => ({ ...f, descriptionUr: e.target.value }))} />
              </Field>
            </div>
          </div>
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
