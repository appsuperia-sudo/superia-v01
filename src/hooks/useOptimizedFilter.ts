import { useMemo } from "react";

export function useOptimizedFilter<T>(
  items: T[],
  searchTerm: string,
  filterFn: (item: T, searchTerm: string) => boolean
) {
  return useMemo(() => {
    if (!searchTerm.trim()) return items;
    
    const normalizedSearch = searchTerm.toLowerCase().trim();
    return items.filter(item => filterFn(item, normalizedSearch));
  }, [items, searchTerm, filterFn]);
}