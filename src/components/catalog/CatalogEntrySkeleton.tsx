import { Skeleton } from "@/components/ui/skeleton";

interface CatalogEntrySkeletonProps {
  count?: number;
}

export function CatalogEntrySkeleton({ count = 6 }: CatalogEntrySkeletonProps) {
  console.log("[CatalogEntrySkeleton] Render", count, "skeletons");
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between p-4 bg-slate-800/40 rounded-lg border border-slate-800"
        >
          <div className="flex items-center gap-3 flex-1">
            <Skeleton className="h-5 w-24 bg-slate-700" />
            <Skeleton className="h-4 w-16 bg-slate-700" />
            <Skeleton className="h-5 w-28 bg-slate-700 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20 bg-slate-700 rounded-full" />
            <Skeleton className="h-5 w-16 bg-slate-700 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogBrandSkeleton() {
  return (
    <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg border border-slate-800 mb-2">
      <Skeleton className="h-6 w-32 bg-slate-700" />
      <Skeleton className="h-5 w-20 bg-slate-700 rounded-full" />
    </div>
  );
}
