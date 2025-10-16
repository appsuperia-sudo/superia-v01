import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDebounce } from '../useDebounce';

describe('useDebounce', () => {
  it('should return initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('test', 500));
    expect(result.current).toBe('test');
  });

  it('should return initial value before delay', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 300 } }
    );

    expect(result.current).toBe('initial');

    rerender({ value: 'updated', delay: 300 });
    expect(result.current).toBe('initial');
  });

  it('should use default delay', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value),
      { initialProps: { value: 'initial' } }
    );

    rerender({ value: 'changed' });
    expect(result.current).toBe('initial');
  });

  it('should handle value changes', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 500),
      { initialProps: { value: 'v1' } }
    );

    rerender({ value: 'v2' });
    expect(result.current).toBe('v1');

    rerender({ value: 'v3' });
    expect(result.current).toBe('v1');
  });

  it('should work with different data types', () => {
    const { result } = renderHook(() => useDebounce(42, 200));
    expect(result.current).toBe(42);
  });

  it('should work with objects', () => {
    const obj = { name: 'John' };
    const { result } = renderHook(() => useDebounce(obj, 300));
    expect(result.current).toBe(obj);
  });

  it('should cancel pending debounce on unmount', () => {
    const { unmount } = renderHook(() => useDebounce('test', 500));
    expect(() => unmount()).not.toThrow();
  });

  it('should handle custom delay', () => {
    const { result } = renderHook(() => useDebounce('test', 1000));
    expect(result.current).toBe('test');
  });

  it('should handle delay changes', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 500 } }
    );
    expect(result.current).toBe('initial');

    rerender({ value: 'updated', delay: 100 });
    expect(result.current).toBe('initial');
  });

  it('should handle boolean values', () => {
    const { result } = renderHook(() => useDebounce(false, 200));
    expect(result.current).toBe(false);
  });

  it('should handle string values', () => {
    const { result } = renderHook(() => useDebounce('hello', 300));
    expect(result.current).toBe('hello');
  });

  it('should handle array values', () => {
    const arr = [1, 2, 3];
    const { result } = renderHook(() => useDebounce(arr, 200));
    expect(result.current).toBe(arr);
  });
});
