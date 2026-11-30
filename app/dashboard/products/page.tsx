"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { formatPrice, type Product } from "../../data/catalog";
import { slugify, useStore } from "../_lib/store";
import { btn, Card, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader } from "../_lib/ui";

type Form = {
  name: string;
  slug: string;
  price: string;
  minQty: string;
  icon: string;
  collection: string;
  image: string;
  description: string;
};

const emptyForm: Form = { name: "", slug: "", price: "", minQty: "", icon: "📦", collection: "", image: "", description: "" };

const toForm = (p: Product): Form => ({
  name: p.name,
  slug: p.slug,
  price: String(p.price),
  minQty: p.minQty ? String(p.minQty) : "",
  icon: p.icon,
  collection: p.collections[0] ?? "",
  image: p.image ?? "",
  description: p.description ?? "",
});

function ProductsPageInner() {
  const { products, collections, saveProduct, deleteProduct } = useStore();
  const params = useSearchParams();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<string | null>(null); // original slug, or "" for new
  const [form, setForm] = useState<Form>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [toast, setToast] = useState("");
  const [openedFromQuery, setOpenedFromQuery] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const openNew = () => {
    setForm({ ...emptyForm, collection: collections[0]?.slug ?? "" });
    setSlugTouched(false);
    setErrors({});
    setEditing("");
  };
  const openEdit = (p: Product) => {
    setForm(toForm(p));
    setSlugTouched(true);
    setErrors({});
    setEditing(p.slug);
  };
  const close = () => setEditing(null);

  // "Add Product" quick action from overview → /dashboard/products?new=1
  if (!openedFromQuery && params.get("new") === "1") {
    setOpenedFromQuery(true);
    openNew();
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setForm((f) => ({ ...f, [k]: v, ...(k === "name" && !slugTouched ? { slug: slugify(v) } : {}) }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    const price = Number(form.price);
    const minQty = form.minQty ? Number(form.minQty) : undefined;
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.slug.trim()) errs.slug = "URL is required";
    else if (products.some((p) => p.slug === form.slug && p.slug !== editing)) errs.slug = "This URL is already used";
    if (!form.price || !(price > 0)) errs.price = "Enter a valid price";
    if (minQty !== undefined && !(minQty >= 1)) errs.minQty = "Must be 1 or more";
    if (!form.collection) errs.collection = "Choose a collection";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const original = editing ? products.find((p) => p.slug === editing) : undefined;
    saveProduct(
      {
        ...original,
        slug: slugify(form.slug),
        name: form.name.trim(),
        price,
        minQty,
        icon: form.icon || "📦",
        collections: [form.collection],
        image: form.image.trim() || undefined,
        description: form.description.trim() || undefined,
      },
      editing || undefined,
    );
    flash(editing ? "Product updated" : "Product added");
    close();
  };

  const q = query.toLowerCase();
  const list = products.filter(
    (p) => (!filter || p.collections.includes(filter)) && (!q || p.name.toLowerCase().includes(q) || p.slug.includes(q)),
  );
  const collectionName = (slug?: string) => collections.find((c) => c.slug === slug)?.name ?? "—";

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products in your store`}
        action={<button className={btn.primary} onClick={openNew}>+ Add Product</button>}
      />

      <Card>
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <input
            type="search"
            placeholder="Search products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputCls} max-w-xs`}
          />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} max-w-xs`}>
            <option value="">All collections</option>
            {collections.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>

        {list.length === 0 ? (
          <EmptyState icon="📦" text="No products found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Collection</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Min Qty</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((p) => (
                  <tr key={p.slug} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xl">{p.icon}</span>
                        <div>
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-400">/products/{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{collectionName(p.collections[0])}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{formatPrice(p.price)}</td>
                    <td className="px-5 py-3 text-slate-600">{p.minQty ?? "—"}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <a href={`/products/${p.slug}`} target="_blank" className={`${btn.icon} text-slate-600`}>View</a>
                      <button onClick={() => openEdit(p)} className={`${btn.icon} text-blue-800`}>Edit</button>
                      <button onClick={() => setToDelete(p)} className={`${btn.icon} text-red-600`}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit */}
      <Modal
        open={editing !== null}
        title={editing ? "Edit Product" : "Add Product"}
        onClose={close}
        wide
        footer={
          <>
            <button className={btn.secondary} onClick={close}>Cancel</button>
            <button className={btn.primary} type="submit" form="product-form">
              {editing ? "Save Changes" : "Add Product"}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Product name *" error={errors.name}>
              <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} autoFocus />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="URL (slug) *" error={errors.slug} hint={`Page: /products/${form.slug || "..."}`}>
              <input
                className={inputCls}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
              />
            </Field>
          </div>
          <Field label="Price (Rs.) *" error={errors.price}>
            <input type="number" min="0" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} />
          </Field>
          <Field label="Minimum quantity" error={errors.minQty} hint="Leave empty if none">
            <input type="number" min="1" className={inputCls} value={form.minQty} onChange={(e) => set("minQty", e.target.value)} />
          </Field>
          <Field label="Collection *" error={errors.collection}>
            <select className={inputCls} value={form.collection} onChange={(e) => set("collection", e.target.value)}>
              <option value="">Select...</option>
              {collections.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Icon (placeholder)" hint="Shown until an image is added">
            <input className={inputCls} value={form.icon} onChange={(e) => set("icon", e.target.value)} maxLength={4} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Image path" hint="e.g. /products/mat-mug.png (image upload comes with the backend)">
              <input className={inputCls} value={form.image} onChange={(e) => set("image", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea rows={4} className={inputCls} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete product?"
        message={<>Are you sure you want to delete <b>{toDelete?.name}</b>? This cannot be undone.</>}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteProduct(toDelete.slug);
          setToDelete(null);
          flash("Product deleted");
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

export default function ProductsPage() {
  return (
    <Suspense>
      <ProductsPageInner />
    </Suspense>
  );
}
