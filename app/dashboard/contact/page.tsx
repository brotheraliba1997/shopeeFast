"use client";

import { useState } from "react";
import { seedContact, useStore, type Branch, type ContactSettings } from "../_lib/store";
import { btn, Card, ConfirmDialog, Field, inputCls, Modal, PageHeader } from "../_lib/ui";

type Errors = Partial<Record<"phones" | "whatsapp" | "email" | "announcement", string>>;

const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const emptyBranch = (): Branch => ({ id: "", name: "", address: "", phone: "", mapUrl: "" });

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="font-bold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

export default function ContactSettingsPage() {
  const { contact, saveContact } = useStore();

  // Edit a draft; nothing is saved until "Save Changes".
  const [draft, setDraft] = useState<ContactSettings>(contact);
  const [errors, setErrors] = useState<Errors>({});
  const [branchForm, setBranchForm] = useState<Branch | null>(null);
  const [branchError, setBranchError] = useState("");
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState("");

  const dirty = JSON.stringify(draft) !== JSON.stringify(contact);
  const set = <K extends keyof ContactSettings>(k: K, v: ContactSettings[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const save = () => {
    const phones = draft.phones.map((p) => p.trim()).filter(Boolean);
    const whatsapp = draft.whatsapp.replace(/\D/g, "");
    const errs: Errors = {};
    if (phones.length === 0) errs.phones = "Add at least one phone number";
    if (!/^92\d{10}$/.test(whatsapp)) errs.whatsapp = "Use format 92XXXXXXXXXX (e.g. 923234133445)";
    if (!emailOk(draft.email.trim())) errs.email = "Enter a valid email";
    if (!draft.announcement.trim()) errs.announcement = "Announcement text is required";
    setErrors(errs);
    if (Object.keys(errs).length) {
      flash("Please fix the highlighted fields");
      return;
    }
    const clean = { ...draft, phones, whatsapp, email: draft.email.trim(), announcement: draft.announcement.trim(), announcementUr: draft.announcementUr?.trim() || undefined };
    saveContact(clean);
    setDraft(clean);
    flash("Contact details saved");
  };

  const saveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm) return;
    if (!branchForm.name.trim() || !branchForm.address.trim()) {
      setBranchError("Name and address are required");
      return;
    }
    const b = { ...branchForm, id: branchForm.id || `br${Date.now()}`, name: branchForm.name.trim(), address: branchForm.address.trim() };
    set(
      "branches",
      draft.branches.some((x) => x.id === b.id) ? draft.branches.map((x) => (x.id === b.id ? b : x)) : [...draft.branches, b],
    );
    setBranchForm(null);
  };

  return (
    <>
      <PageHeader
        title="Contact"
        subtitle="Phone numbers, WhatsApp, email, branches and social links shown across the store."
        action={
          <div className="flex gap-3">
            <button className={btn.secondary} onClick={() => setDraft(contact)} disabled={!dirty}>
              Discard
            </button>
            <button className={btn.primary} onClick={save} disabled={!dirty}>
              Save Changes
            </button>
          </div>
        }
      />

      {dirty && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          You have unsaved changes.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Phones / WhatsApp / Email */}
        <Section title="Contact Details" subtitle="Shown in the header, footer and product pages.">
          <div className="space-y-4">
            <div>
              <span className="mb-1 block text-sm font-semibold text-slate-700">Phone numbers *</span>
              <div className="space-y-2">
                {draft.phones.map((p, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      className={inputCls}
                      value={p}
                      placeholder="03XX-XXXXXXX"
                      onChange={(e) => set("phones", draft.phones.map((x, j) => (j === i ? e.target.value : x)))}
                    />
                    <button
                      type="button"
                      aria-label="Remove number"
                      onClick={() => set("phones", draft.phones.filter((_, j) => j !== i))}
                      className={`${btn.icon} text-red-600`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              {errors.phones && <p className="mt-1 text-xs text-red-600">{errors.phones}</p>}
              <button type="button" onClick={() => set("phones", [...draft.phones, ""])} className="mt-2 text-sm font-semibold text-blue-800 hover:underline">
                + Add number
              </button>
            </div>

            <Field label="WhatsApp number *" error={errors.whatsapp} hint="Used for 'Order on WhatsApp' buttons. Format: 923234133445">
              <input className={inputCls} value={draft.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
            </Field>
            <Field label="Email *" error={errors.email}>
              <input type="email" className={inputCls} value={draft.email} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <Field label="Support hours">
              <input className={inputCls} value={draft.supportHours} onChange={(e) => set("supportHours", e.target.value)} placeholder="e.g. Mon–Sat, 9am–9pm" />
            </Field>
          </div>
        </Section>

        {/* Announcement */}
        <Section title="Announcement Bar" subtitle="The scrolling line at the very top of the store.">
          <Field label="Text *" error={errors.announcement}>
            <textarea rows={3} className={inputCls} value={draft.announcement} onChange={(e) => set("announcement", e.target.value)} />
          </Field>
          <div className="mt-3">
            <Field label="Text in Urdu (optional)" hint="Shown on the Urdu website. If empty, the English text is shown.">
              <textarea dir="rtl" lang="ur" rows={2} className={inputCls} value={draft.announcementUr ?? ""} onChange={(e) => set("announcementUr", e.target.value)} placeholder="مثلاً: کسٹم پرنٹنگ • بلک آرڈرز • ہول سیل ریٹ" />
            </Field>
          </div>
          <p className="mb-2 mt-4 text-xs font-semibold uppercase text-slate-500">Preview</p>
          <div className="overflow-hidden rounded-lg bg-blue-900 py-2 text-xs font-semibold tracking-wide text-white">
            <div className="marquee flex w-max gap-16 whitespace-nowrap">
              <span>{draft.announcement || "…"}</span>
              <span>{draft.announcement || "…"}</span>
            </div>
          </div>
        </Section>

        {/* Branches */}
        <Section title="Branches / Locations" subtitle="Shown in the footer.">
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {draft.branches.length === 0 && <li className="p-4 text-sm text-slate-500">No branches added.</li>}
            {draft.branches.map((b) => (
              <li key={b.id} className="flex items-start gap-3 p-3">
                <span className="text-xl">📍</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">{b.name}</p>
                  <p className="text-sm text-slate-600">{b.address}</p>
                  {b.phone && <p className="text-xs text-slate-500">📞 {b.phone}</p>}
                </div>
                <button onClick={() => { setBranchForm({ ...emptyBranch(), ...b }); setBranchError(""); }} className={`${btn.icon} text-blue-800`}>
                  Edit
                </button>
                <button onClick={() => setBranchToDelete(b)} className={`${btn.icon} text-red-600`}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
          <button
            onClick={() => { setBranchForm(emptyBranch()); setBranchError(""); }}
            className="mt-3 text-sm font-semibold text-blue-800 hover:underline"
          >
            + Add branch
          </button>
        </Section>

        {/* Socials */}
        <Section title="Social Media Links" subtitle="Leave a link empty to hide that icon.">
          <div className="space-y-3">
            {draft.socials.map((s, i) => (
              <Field key={s.name} label={s.name}>
                <input
                  className={inputCls}
                  value={s.url === "#" ? "" : s.url}
                  placeholder={`https://${s.name.toLowerCase()}.com/yourpage`}
                  onChange={(e) =>
                    set("socials", draft.socials.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))
                  }
                />
              </Field>
            ))}
          </div>
        </Section>
      </div>

      <div className="mt-6 flex justify-between">
        <button onClick={() => setConfirmReset(true)} className="text-sm font-semibold text-slate-500 hover:text-red-600">
          Reset to default contact details
        </button>
        <button className={btn.primary} onClick={save} disabled={!dirty}>
          Save Changes
        </button>
      </div>

      {/* Branch add/edit */}
      <Modal
        open={branchForm !== null}
        title={branchForm?.id ? "Edit Branch" : "Add Branch"}
        onClose={() => setBranchForm(null)}
        footer={
          <>
            <button className={btn.secondary} onClick={() => setBranchForm(null)}>Cancel</button>
            <button className={btn.primary} type="submit" form="branch-form">
              {branchForm?.id ? "Update" : "Add"}
            </button>
          </>
        }
      >
        {branchForm && (
          <form id="branch-form" onSubmit={saveBranch} className="space-y-4">
            <Field label="Branch name *">
              <input className={inputCls} autoFocus value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} placeholder="e.g. Karachi Branch" />
            </Field>
            <Field label="Address *">
              <textarea rows={2} className={inputCls} value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} />
            </Field>
            <Field label="Branch phone">
              <input className={inputCls} value={branchForm.phone ?? ""} onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })} />
            </Field>
            <Field label="Google Maps link">
              <input className={inputCls} value={branchForm.mapUrl ?? ""} onChange={(e) => setBranchForm({ ...branchForm, mapUrl: e.target.value })} placeholder="https://maps.google.com/..." />
            </Field>
            {branchError && <p className="text-sm text-red-600">{branchError}</p>}
            <p className="text-xs text-slate-500">Branch changes are saved when you click “Save Changes”.</p>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={branchToDelete !== null}
        title="Remove branch?"
        message={<>Remove <b>{branchToDelete?.name}</b>? (Click “Save Changes” afterwards to apply.)</>}
        confirmLabel="Remove"
        onCancel={() => setBranchToDelete(null)}
        onConfirm={() => {
          if (branchToDelete) set("branches", draft.branches.filter((b) => b.id !== branchToDelete.id));
          setBranchToDelete(null);
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset contact details?"
        message="This will restore the original phone numbers, email, branches and links."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          const d = seedContact();
          saveContact(d);
          setDraft(d);
          setErrors({});
          setConfirmReset(false);
          flash("Contact details reset");
        }}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[110] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}
