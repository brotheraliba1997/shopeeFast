// Skeleton shown while a collection page loads (also the Suspense boundary for new collections).
export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="h-44 bg-brand-900/80" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
