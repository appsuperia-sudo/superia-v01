import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton pour Card générique
 */
export function SkeletonCard() {
  console.log('💀 SkeletonCard - Render');
  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <Skeleton className="h-6 w-3/4 bg-slate-700" />
        <Skeleton className="h-4 w-1/2 bg-slate-700 mt-2" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-full bg-slate-700" />
        <Skeleton className="h-4 w-5/6 bg-slate-700" />
        <Skeleton className="h-4 w-4/6 bg-slate-700" />
      </CardContent>
    </Card>
  );
}

/**
 * Skeleton pour liste d'items
 */
export function SkeletonList({ count = 3 }: { count?: number }) {
  console.log('💀 SkeletonList - Render', count, 'items');
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="bg-slate-800 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <Skeleton className="h-5 w-40 bg-slate-700" />
                <Skeleton className="h-3 w-32 bg-slate-700 mt-2" />
              </div>
              <Skeleton className="h-6 w-20 bg-slate-700 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full bg-slate-700 mb-2" />
            <Skeleton className="h-4 w-3/4 bg-slate-700" />
            <div className="flex gap-2 mt-4">
              <Skeleton className="h-8 flex-1 bg-slate-700" />
              <Skeleton className="h-8 flex-1 bg-slate-700" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/**
 * Skeleton pour table
 */
export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  console.log('💀 SkeletonTable - Render', rows, 'rows x', cols, 'cols');
  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex gap-4 p-3 bg-slate-800 rounded-lg border border-slate-700">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1 bg-slate-700" />
        ))}
      </div>

      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-4 p-3 bg-slate-800/50 rounded-lg">
          {Array.from({ length: cols }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-4 flex-1 bg-slate-700" />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton pour stats cards
 */
export function SkeletonStats({ count = 4 }: { count?: number }) {
  console.log('💀 SkeletonStats - Render', count, 'cards');
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="bg-slate-800 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Skeleton className="h-10 w-10 rounded-full bg-slate-700" />
              <Skeleton className="h-4 w-16 bg-slate-700" />
            </div>
            <Skeleton className="h-8 w-20 bg-slate-700 mb-1" />
            <Skeleton className="h-3 w-24 bg-slate-700" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/**
 * Skeleton pour formulaire
 */
export function SkeletonForm({ fields = 5 }: { fields?: number }) {
  console.log('💀 SkeletonForm - Render', fields, 'fields');
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-32 bg-slate-700" />
          <Skeleton className="h-10 w-full bg-slate-700 rounded-md" />
        </div>
      ))}
      <div className="flex gap-3 pt-4">
        <Skeleton className="h-10 flex-1 bg-slate-700" />
        <Skeleton className="h-10 flex-1 bg-slate-700" />
      </div>
    </div>
  );
}

/**
 * Skeleton pour dashboard
 */
export function SkeletonDashboard() {
  console.log('💀 SkeletonDashboard - Render');
  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-64 bg-slate-700 mb-2" />
          <Skeleton className="h-4 w-40 bg-slate-700" />
        </div>
        <Skeleton className="h-10 w-32 bg-slate-700" />
      </div>

      {/* Stats */}
      <SkeletonStats count={4} />

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <Skeleton className="h-6 w-48 bg-slate-700" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full bg-slate-700" />
          </CardContent>
        </Card>
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <Skeleton className="h-6 w-48 bg-slate-700" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full bg-slate-700" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
