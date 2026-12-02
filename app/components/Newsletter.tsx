"use client";

import { useState } from "react";
import { useLang } from "../i18n/LangProvider";

export default function Newsletter() {
  const { t } = useLang();
  const [done, setDone] = useState(false);

  return (
    <section className="bg-gradient-to-r from-brand-900 to-brand-700 py-12 text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 text-center md:flex-row md:justify-between md:text-start">
        <div>
          <h2 className="text-2xl font-extrabold">{t.newsletterTitle}</h2>
          <p className="mt-1 text-brand-100">
            {t.newsletterText}
          </p>
        </div>
        {done ? (
          <p className="font-semibold text-orange-300">{t.newsletterThanks}</p>
        ) : (
          <form
            className="flex w-full max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              setDone(true);
            }}
          >
            <input
              type="email"
              required
              placeholder={t.emailPlaceholder}
              className="w-full rounded-s-full px-5 py-3 text-sm text-slate-900 outline-none bg-white"
            />
            <button className="rounded-e-full bg-orange-500 px-6 font-semibold hover:bg-orange-600">
              {t.submit}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
