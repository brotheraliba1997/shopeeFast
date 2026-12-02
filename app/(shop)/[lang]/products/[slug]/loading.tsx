// Skeleton shown while a product page loads (also the Suspense boundary for new products).
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-6">
      <div className="h-4 w-64 rounded bg-slate-100" />
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="aspect-square rounded-2xl bg-slate-100" />
        <div className="space-y-4">
          <div className="h-4 w-32 rounded bg-slate-100" />
          <div className="h-9 w-3/4 rounded bg-slate-100" />
          <div className="h-8 w-40 rounded bg-slate-100" />
          <div className="h-24 rounded bg-slate-100" />
          <div className="h-12 rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
