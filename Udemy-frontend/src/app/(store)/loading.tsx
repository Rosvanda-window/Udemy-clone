export default function StoreLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-[1340px] px-6 py-8">
      <span className="sr-only">Loading…</span>
      <div className="mb-8 h-64 animate-pulse rounded-lg bg-muted" />
      <div className="mb-4 h-7 w-72 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-5 gap-4">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-video animate-pulse rounded-md bg-muted" />
            <div className="h-4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
