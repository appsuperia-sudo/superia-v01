import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { OptimizedList } from '../optimized-list';

vi.mock('@/hooks/useVirtualList', () => ({
  useVirtualList: vi.fn(() => ({
    virtualItems: [],
    totalHeight: 0,
    offsetY: 0,
    handleScroll: vi.fn(),
  })),
}));

describe('OptimizedList', () => {
  const mockItems = [
    { id: 1, name: 'Item 1' },
    { id: 2, name: 'Item 2' },
    { id: 3, name: 'Item 3' },
  ];

  const mockRenderItem = (item: typeof mockItems[0]) => <div>{item.name}</div>;
  const mockKeyExtractor = (item: typeof mockItems[0]) => String(item.id);

  it('should render list container', () => {
    const { container } = render(
      <OptimizedList
        items={mockItems}
        itemHeight={50}
        containerHeight={200}
        renderItem={mockRenderItem}
        keyExtractor={mockKeyExtractor}
      />
    );

    expect(container.querySelector('.optimized-list')).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <OptimizedList
        items={mockItems}
        itemHeight={50}
        containerHeight={200}
        renderItem={mockRenderItem}
        keyExtractor={mockKeyExtractor}
        className="custom-class"
      />
    );

    const list = container.querySelector('.optimized-list');
    expect(list).toHaveClass('custom-class');
  });

  it('should apply container height style', () => {
    const { container } = render(
      <OptimizedList
        items={mockItems}
        itemHeight={50}
        containerHeight={300}
        renderItem={mockRenderItem}
        keyExtractor={mockKeyExtractor}
      />
    );

    const list = container.querySelector('.optimized-list') as HTMLElement;
    expect(list.style.height).toBe('300px');
  });

  it('should handle empty items array', () => {
    const { container } = render(
      <OptimizedList
        items={[]}
        itemHeight={50}
        containerHeight={200}
        renderItem={mockRenderItem}
        keyExtractor={mockKeyExtractor}
      />
    );

    expect(container.querySelector('.optimized-list')).toBeInTheDocument();
  });

  it('should render with different item heights', () => {
    const { container } = render(
      <OptimizedList
        items={mockItems}
        itemHeight={100}
        containerHeight={400}
        renderItem={mockRenderItem}
        keyExtractor={mockKeyExtractor}
      />
    );

    expect(container.querySelector('.optimized-list')).toBeInTheDocument();
  });

  it('should work with different data types', () => {
    const stringItems = ['a', 'b', 'c'];
    const stringRenderItem = (item: string) => <div>{item}</div>;
    const stringKeyExtractor = (item: string, index: number) => `${item}-${index}`;

    const { container } = render(
      <OptimizedList
        items={stringItems}
        itemHeight={50}
        containerHeight={200}
        renderItem={stringRenderItem}
        keyExtractor={stringKeyExtractor}
      />
    );

    expect(container.querySelector('.optimized-list')).toBeInTheDocument();
  });

  it('should render inner container', () => {
    const { container } = render(
      <OptimizedList
        items={mockItems}
        itemHeight={50}
        containerHeight={200}
        renderItem={mockRenderItem}
        keyExtractor={mockKeyExtractor}
      />
    );

    const innerDivs = container.querySelectorAll('div');
    expect(innerDivs.length).toBeGreaterThan(0);
  });
});
