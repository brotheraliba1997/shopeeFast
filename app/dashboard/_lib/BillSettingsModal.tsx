"use client";

import { useState } from "react";
import { seedBillSettings, useStore, type BillSettings } from "./store";
import { btn, Field, inputCls, Modal } from "./ui";

// Company details printed on every bill/PDF.
export default function BillSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { billSettings, saveBillSettings } = useStore();
  const [form, setForm] = useState<BillSettings>(billSettings);
  const set = (k: keyof BillSettings, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal
      open={open}
      title="Invoice Settings (Company Details)"
      onClose={onClose}
      wide
      footer={
        <>
          <button className={`${btn.secondary} mr-auto`} onClick={() => setForm(seedBillSettings())}>Restore defaults</button>
          <button className={btn.secondary} onClick={onClose}>Cancel</button>
          <button
            className={btn.primary}
            onClick={() => {
              saveBillSettings(form);
              onClose();
            }}
          >
            Save
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Company name"><input className={inputCls} value={form.companyName} onChange={(e) => set("companyName", e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Tagline"><input className={inputCls} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Address"><input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
        </div>
        <Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="Email"><input className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field label="Terms & conditions"><textarea rows={3} className={inputCls} value={form.terms} onChange={(e) => set("terms", e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Footer message"><input className={inputCls} value={form.footer} onChange={(e) => set("footer", e.target.value)} /></Field>
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">These details appear on every bill and downloaded PDF.</p>
    </Modal>
  );
}
