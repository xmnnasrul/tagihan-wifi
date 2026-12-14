import { Skeleton } from '@/components/ui/skeleton';

export default function PageSkeleton() {
  return (
    <div role="status" className="min-h-[60vh] space-y-6 px-5 py-6 sm:px-8" aria-label="Memuat halaman">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-24 rounded-card bg-[var(--ll-muted)]/10" />
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-20 rounded-card bg-[var(--ll-muted)]/10" />
        ))}
      </div>
    </div>
  );
}
