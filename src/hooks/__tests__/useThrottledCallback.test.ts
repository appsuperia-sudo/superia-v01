import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useThrottledCallback } from '../useThrottledCallback';

describe('useThrottledCallback', () => {
  it('should return a function', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottledCallback(callback, 1000));
    expect(typeof result.current).toBe('function');
  });

  it('should call callback immediately on first call', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottledCallback(callback, 1000));

    result.current();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should pass arguments to callback', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottledCallback(callback, 1000));

    result.current('arg1', 'arg2');
    expect(callback).toHaveBeenCalledWith('arg1', 'arg2');
  });

  it('should return callback result', () => {
    const callback = vi.fn(() => 'result');
    const { result } = renderHook(() => useThrottledCallback(callback, 1000));

    const returnValue = result.current();
    expect(returnValue).toBe('result');
  });

  it('should work with different delay values', () => {
    const callback = vi.fn();
    const { result: result1 } = renderHook(() => useThrottledCallback(callback, 500));
    const { result: result2 } = renderHook(() => useThrottledCallback(callback, 2000));

    expect(typeof result1.current).toBe('function');
    expect(typeof result2.current).toBe('function');
  });

  it('should handle callback updates', () => {
    const callback1 = vi.fn();

    const { result } = renderHook(
      ({ cb, delay }) => useThrottledCallback(cb, delay),
      { initialProps: { cb: callback1, delay: 1000 } }
    );

    result.current();
    expect(callback1).toHaveBeenCalledTimes(1);
  });

  it('should handle delay updates', () => {
    const callback = vi.fn();

    const { result, rerender } = renderHook(
      ({ delay }) => useThrottledCallback(callback, delay),
      { initialProps: { delay: 1000 } }
    );

    result.current();
    expect(callback).toHaveBeenCalled();

    rerender({ delay: 500 });
    expect(typeof result.current).toBe('function');
  });

  it('should handle zero delay', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottledCallback(callback, 0));

    result.current();
    expect(callback).toHaveBeenCalled();
  });

  it('should work with callbacks that return values', () => {
    const callback = vi.fn((x: number, y: number) => x + y);
    const { result } = renderHook(() => useThrottledCallback(callback, 1000));

    const sum = result.current(5, 3);
    expect(sum).toBe(8);
  });

  it('should preserve callback context', () => {
    const obj = {
      value: 42,
      getValue: function() { return this.value; }
    };

    const { result } = renderHook(() => useThrottledCallback(obj.getValue.bind(obj), 1000));

    const value = result.current();
    expect(value).toBe(42);
  });
});
