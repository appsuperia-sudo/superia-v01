import React, { memo, useMemo } from 'react';
import { useVirtualList } from '@/hooks/useVirtualList';

interface OptimizedListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  className?: string;
}

function OptimizedListInner<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  keyExtractor,
  className = ""
}: OptimizedListProps<T>) {
  const { virtualItems, totalHeight, offsetY, handleScroll } = useVirtualList(items, {
    itemHeight,
    containerHeight
  });

  const containerStyle = useMemo(() => ({
    height: containerHeight,
    overflow: 'auto' as const
  }), [containerHeight]);

  const innerStyle = useMemo(() => ({
    height: totalHeight,
    position: 'relative' as const
  }), [totalHeight]);

  const contentStyle = useMemo(() => ({
    transform: `translateY(${offsetY}px)`
  }), [offsetY]);

  return (
    <div 
      className={`optimized-list ${className}`}
      style={containerStyle}
      onScroll={handleScroll}
    >
      <div style={innerStyle}>
        <div style={contentStyle}>
          {virtualItems.map(({ item, index }) => (
            <div 
              key={keyExtractor(item, index)}
              style={{ height: itemHeight }}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const OptimizedList = memo(OptimizedListInner) as <T>(
  props: OptimizedListProps<T>
) => React.ReactElement;