"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Only allow redirects inside the dashboard.
  const next = params.get("next");
  const target = next && next.startsWith("/dashboard") ? next : "/dashboard";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      router.replace(target);
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-semibold text-slate-700">Email</label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-black outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-semibold text-slate-700">Password</label>
        <div className="relative">
          <input
            id="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 pr-16 text-black outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-800"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-blue-800 py-3 font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
      >
        {loading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-1">
      {/* Left brand panel */}
      <div className="hidden flex-1 flex-col justify-between bg-gradient-to-br from-blue-950 via-blue-800 to-sky-600 p-12 text-white lg:flex">
        <Link href="/" className="text-3xl font-extrabold">
          KTM <span className="text-orange-400">Traders</span>
        </Link>
        <div>
          <h1 className="text-4xl font-extrabold leading-tight">
            Manage your store
            <br />
            from one place.
          </h1>
          <p className="mt-4 max-w-md text-blue-100">
            Products, collections, orders and bills — add, edit and track everything from the admin dashboard.
          </p>
          <div className="mt-10 flex gap-6 text-5xl opacity-90">
            <span>☕</span><span>🎁</span><span>🔑</span><span>🖨️</span>
          </div>
        </div>
        <p className="text-sm text-blue-200">© 2026 ShopeeFast Print Solutions</p>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 block text-center text-3xl font-extrabold text-blue-800 lg:hidden">
            KTM <span className="text-orange-500">Traders</span>
          </Link>

          <div className="rounded-2xl bg-white p-8 shadow-xl">
            <h2 className="text-2xl font-extrabold text-slate-900">Admin sign in</h2>
            <p className="mt-1 text-sm text-slate-500">Welcome back! Please enter your details.</p>
            <Suspense>
              <LoginForm />
            </Suspense>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            <Link href="/" className="font-semibold text-blue-800 hover:underline">← Back to store</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
