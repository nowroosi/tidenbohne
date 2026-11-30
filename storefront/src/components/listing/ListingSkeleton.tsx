import { Skeleton } from "@/components/ui/Skeleton";

/** Placeholder grid while the listing streams in (shown only if it takes a moment). */
export function ListingSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3">
      <span className="sr-only">Produkte werden geladen</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          className="flex flex-col gap-4 rounded-lg border border-border bg-surface-raised px-3 pt-3 pb-4"
        >
          <Skeleton variant="image" />
          <div className="grid gap-2 px-1">
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="w-4/5" />
          </div>
          <div className="grid gap-3 px-1">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-(--control-md) w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
