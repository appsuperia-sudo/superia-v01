import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useOptimizedFilter } from '../useOptimizedFilter';

describe('useOptimizedFilter', () => {
  const mockItems = [
    { id: 1, name: 'Apple' },
    { id: 2, name: 'Banana' },
    { id: 3, name: 'Cherry' },
    { id: 4, name: 'Date' },
  ];

  const mockFilterFn = (item: typeof mockItems[0], searchTerm: string) =>
    item.name.toLowerCase().includes(searchTerm);

  it('should return all items when search term is empty', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, '', mockFilterFn)
    );

    expect(result.current).toEqual(mockItems);
    expect(result.current.length).toBe(4);
  });

  it('should return all items when search term is whitespace', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, '   ', mockFilterFn)
    );

    expect(result.current).toEqual(mockItems);
  });

  it('should filter items based on search term', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, 'apple', mockFilterFn)
    );

    expect(result.current.length).toBe(1);
    expect(result.current[0].name).toBe('Apple');
  });

  it('should be case insensitive', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, 'APPLE', mockFilterFn)
    );

    expect(result.current.length).toBe(1);
    expect(result.current[0].name).toBe('Apple');
  });

  it('should trim search term', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, '  banana  ', mockFilterFn)
    );

    expect(result.current.length).toBe(1);
    expect(result.current[0].name).toBe('Banana');
  });

  it('should return empty array when no matches', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, 'xyz', mockFilterFn)
    );

    expect(result.current).toEqual([]);
  });

  it('should handle empty items array', () => {
    const { result } = renderHook(() =>
      useOptimizedFilter([], 'test', mockFilterFn)
    );

    expect(result.current).toEqual([]);
  });

  it('should work with different filter functions', () => {
    const lengthFilterFn = (item: typeof mockItems[0], searchTerm: string) =>
      item.name.length >= parseInt(searchTerm);

    const { result } = renderHook(() =>
      useOptimizedFilter(mockItems, '6', lengthFilterFn)
    );

    expect(result.current.length).toBe(2); // Banana and Cherry
  });

  it('should memoize results', () => {
    const { result, rerender } = renderHook(
      ({ items, search }) => useOptimizedFilter(items, search, mockFilterFn),
      { initialProps: { items: mockItems, search: 'apple' } }
    );

    const firstResult = result.current;

    rerender({ items: mockItems, search: 'apple' });
    expect(result.current).toBe(firstResult);
  });

  it('should update when search term changes', () => {
    const { result, rerender } = renderHook(
      ({ search }) => useOptimizedFilter(mockItems, search, mockFilterFn),
      { initialProps: { search: 'apple' } }
    );

    expect(result.current.length).toBe(1);

    rerender({ search: 'banana' });
    expect(result.current.length).toBe(1);
    expect(result.current[0].name).toBe('Banana');
  });

  it('should work with number items', () => {
    const numbers = [1, 2, 3, 4, 5];
    const numberFilter = (item: number, search: string) =>
      item.toString().includes(search);

    const { result } = renderHook(() =>
      useOptimizedFilter(numbers, '2', numberFilter)
    );

    expect(result.current).toEqual([2]);
  });

  it('should work with string items', () => {
    const strings = ['hello', 'world', 'test', 'hello world'];
    const stringFilter = (item: string, search: string) =>
      item.includes(search);

    const { result } = renderHook(() =>
      useOptimizedFilter(strings, 'hello', stringFilter)
    );

    expect(result.current.length).toBe(2);
  });
});
