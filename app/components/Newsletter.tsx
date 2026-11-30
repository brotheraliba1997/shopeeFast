"use client";

import { useState } from "react";

export default function Newsletter() {
  const [done, setDone] = useState(false);

  return (
    <section className="bg-gradient-to-r from-blue-900 to-blue-700 py-12 text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 text-center md:flex-row md:justify-between md:text-left">
        <div>
          <h2 className="text-2xl font-extrabold">Join Our Newsletter</h2>
          <p className="mt-1 text-blue-100">
            Sign up for exclusive updates, new arrivals &amp; insider only discounts.
          </p>
        </div>
        {done ? (
          <p className="font-semibold text-orange-300">Thank you for subscribing! ✓</p>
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
              placeholder="Enter your email"
              className="w-full rounded-l-full px-5 py-3 text-sm text-slate-900 outline-none bg-white"
            />
            <button className="rounded-r-full bg-orange-500 px-6 font-semibold hover:bg-orange-600">
              Submit
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
