import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useDebounce } from '../useDebounce';
import { useThrottledCallback } from '../useThrottledCallback';
import { useOptimizedFilter } from '../useOptimizedFilter';

describe('Utility Hooks', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('useDebounce', () => {
    it('should return initial value immediately', () => {
      const { result } = renderHook(() => useDebounce('initial', 300));
      expect(result.current).toBe('initial');
    });

    it('should debounce value changes with default delay (300ms)', async () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        { initialProps: { value: 'first' } }
      );

      expect(result.current).toBe('first');

      // Change value
      rerender({ value: 'second' });

      // Value should not change immediately
      expect(result.current).toBe('first');

      // Fast forward 299ms - still old value
      act(() => {
        vi.advanceTimersByTime(299);
      });
      expect(result.current).toBe('first');

      // Fast forward 1ms more (total 300ms) - now updates
      await act(async () => {
        vi.advanceTimersByTime(1);
      });

      expect(result.current).toBe('second');
    });

    it('should debounce value changes with custom delay', async () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'first' } }
      );

      rerender({ value: 'second' });

      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(result.current).toBe('first');

      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      expect(result.current).toBe('second');
    });

    it('should cancel previous timeout when value changes rapidly', async () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        { initialProps: { value: 'first' } }
      );

      // Change value multiple times rapidly
      rerender({ value: 'second' });
      act(() => {
        vi.advanceTimersByTime(100);
      });

      rerender({ value: 'third' });
      act(() => {
        vi.advanceTimersByTime(100);
      });

      rerender({ value: 'fourth' });

      // Only the last value should be set after full delay
      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toBe('fourth');
    });

    it('should work with different types (number)', async () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        { initialProps: { value: 42 } }
      );

      expect(result.current).toBe(42);

      rerender({ value: 100 });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toBe(100);
    });

    it('should work with complex objects', async () => {
      const obj1 = { name: 'John', age: 30 };
      const obj2 = { name: 'Jane', age: 25 };

      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        { initialProps: { value: obj1 } }
      );

      expect(result.current).toEqual(obj1);

      rerender({ value: obj2 });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toEqual(obj2);
    });
  });

  describe('useThrottledCallback', () => {
    it('should call callback immediately on first call', () => {
      const callback = vi.fn();
      const { result } = renderHook(() => useThrottledCallback(callback, 1000));

      act(() => {
        result.current();
      });

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should throttle subsequent calls within delay', () => {
      const callback = vi.fn();
      const { result } = renderHook(() => useThrottledCallback(callback, 1000));

      // First call - should execute
      act(() => {
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(1);

      // Second call within 1000ms - should NOT execute
      act(() => {
        vi.advanceTimersByTime(500);
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(1);

      // Third call still within 1000ms - should NOT execute
      act(() => {
        vi.advanceTimersByTime(300);
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should allow call after delay has passed', () => {
      const callback = vi.fn();
      const { result } = renderHook(() => useThrottledCallback(callback, 1000));

      // First call
      act(() => {
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(1);

      // Wait full delay + 1ms
      act(() => {
        vi.advanceTimersByTime(1001);
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(2);
    });

    it('should pass arguments correctly', () => {
      const callback = vi.fn();
      const { result } = renderHook(() =>
        useThrottledCallback((a: number, b: string) => callback(a, b), 1000)
      );

      act(() => {
        result.current(42, 'test');
      });

      expect(callback).toHaveBeenCalledWith(42, 'test');
    });

    it('should preserve callback return value', () => {
      const callback = vi.fn((x: number) => x * 2);
      const { result } = renderHook(() => useThrottledCallback(callback, 1000));

      let returnValue: number | undefined;
      act(() => {
        returnValue = result.current(5);
      });

      expect(returnValue).toBe(10);
    });

    it('should update when callback changes', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      const { result, rerender } = renderHook(
        ({ cb }) => useThrottledCallback(cb, 1000),
        { initialProps: { cb: callback1 } }
      );

      act(() => {
        result.current();
      });
      expect(callback1).toHaveBeenCalledTimes(1);

      // Change callback
      rerender({ cb: callback2 });

      act(() => {
        vi.advanceTimersByTime(1001);
        result.current();
      });

      expect(callback2).toHaveBeenCalledTimes(1);
      expect(callback1).toHaveBeenCalledTimes(1);
    });

    it('should respect different delay values', () => {
      const callback = vi.fn();
      const { result } = renderHook(() => useThrottledCallback(callback, 500));

      act(() => {
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(400);
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(100);
        result.current();
      });
      expect(callback).toHaveBeenCalledTimes(2);
    });
  });

  describe('useOptimizedFilter', () => {
    const items = [
      { id: 1, name: 'Apple', category: 'fruit' },
      { id: 2, name: 'Banana', category: 'fruit' },
      { id: 3, name: 'Carrot', category: 'vegetable' },
      { id: 4, name: 'Avocado', category: 'fruit' },
    ];

    const filterFn = (item: typeof items[0], search: string) =>
      item.name.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search);

    it('should return all items when search is empty', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, '', filterFn)
      );

      expect(result.current).toEqual(items);
      expect(result.current.length).toBe(4);
    });

    it('should return all items when search is only whitespace', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, '   ', filterFn)
      );

      expect(result.current).toEqual(items);
    });

    it('should filter items by name (case insensitive)', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, 'apple', filterFn)
      );

      expect(result.current).toEqual([
        { id: 1, name: 'Apple', category: 'fruit' },
      ]);
    });

    it('should filter items by name with uppercase search', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, 'BANANA', filterFn)
      );

      expect(result.current).toEqual([
        { id: 2, name: 'Banana', category: 'fruit' },
      ]);
    });

    it('should filter items by category', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, 'vegetable', filterFn)
      );

      expect(result.current).toEqual([
        { id: 3, name: 'Carrot', category: 'vegetable' },
      ]);
    });

    it('should filter items with partial match', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, 'a', filterFn)
      );

      // Should match: Apple (a), Banana (a), Carrot (a), Avocado (a)
      expect(result.current.length).toBe(4);
    });

    it('should return empty array when no matches', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, 'xyz', filterFn)
      );

      expect(result.current).toEqual([]);
    });

    it('should trim search term before filtering', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter(items, '  apple  ', filterFn)
      );

      expect(result.current).toEqual([
        { id: 1, name: 'Apple', category: 'fruit' },
      ]);
    });

    it('should memoize results (same items + search)', () => {
      const { result, rerender } = renderHook(
        ({ items, search }) => useOptimizedFilter(items, search, filterFn),
        { initialProps: { items, search: 'fruit' } }
      );

      const firstResult = result.current;

      // Re-render with same props
      rerender({ items, search: 'fruit' });

      // Should return same reference
      expect(result.current).toBe(firstResult);
    });

    it('should recompute when search term changes', () => {
      const { result, rerender } = renderHook(
        ({ search }) => useOptimizedFilter(items, search, filterFn),
        { initialProps: { search: 'fruit' } }
      );

      expect(result.current.length).toBe(3); // Apple, Banana, Avocado

      rerender({ search: 'vegetable' });

      expect(result.current.length).toBe(1); // Carrot
    });

    it('should recompute when items change', () => {
      const { result, rerender } = renderHook(
        ({ items }) => useOptimizedFilter(items, 'a', filterFn),
        { initialProps: { items } }
      );

      expect(result.current.length).toBe(4);

      const newItems = [items[0], items[1]]; // Only 2 items
      rerender({ items: newItems });

      expect(result.current.length).toBe(2);
    });

    it('should work with custom filter functions', () => {
      const customFilter = (item: typeof items[0], search: string) =>
        item.id.toString() === search;

      const { result } = renderHook(() =>
        useOptimizedFilter(items, '2', customFilter)
      );

      expect(result.current).toEqual([
        { id: 2, name: 'Banana', category: 'fruit' },
      ]);
    });

    it('should handle empty items array', () => {
      const { result } = renderHook(() =>
        useOptimizedFilter([], 'test', filterFn)
      );

      expect(result.current).toEqual([]);
    });

    it('should preserve original items when search becomes empty', () => {
      const { result, rerender } = renderHook(
        ({ search }) => useOptimizedFilter(items, search, filterFn),
        { initialProps: { search: 'apple' } }
      );

      expect(result.current.length).toBe(1);

      rerender({ search: '' });

      expect(result.current).toEqual(items);
      expect(result.current.length).toBe(4);
    });
  });
});
