export default function PageSkeleton() {
  return (
    <div role="status" className="min-h-[60vh] space-y-6" aria-label="Memuat halaman">
      <div className="space-y-2">
        <div className="h-7 w-48 motion-safe:animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-80 max-w-full motion-safe:animate-pulse rounded-md bg-muted" />
      </div>
      <div className="h-24 motion-safe:animate-pulse rounded-xl bg-card" />
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-20 motion-safe:animate-pulse rounded-xl bg-card" />
        ))}
      </div>
    </div>
  );
}
