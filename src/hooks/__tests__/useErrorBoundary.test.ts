import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useErrorBoundary } from '../useErrorBoundary';

describe('useErrorBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with no error', () => {
    const { result } = renderHook(() => useErrorBoundary());
    expect(result.current.error).toBeNull();
  });

  it('should capture error with message', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const testError = new Error('Test error message');

    act(() => {
      result.current.captureError(testError);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toBe('Test error message');
  });

  it('should capture error with stack trace', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const testError = new Error('Error with stack');

    act(() => {
      result.current.captureError(testError);
    });

    expect(result.current.error?.stack).toBeDefined();
  });

  it('should capture error with timestamp', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const before = new Date();

    act(() => {
      result.current.captureError(new Error('Timed error'));
    });

    const after = new Date();
    expect(result.current.error?.timestamp).toBeInstanceOf(Date);
    expect(result.current.error?.timestamp.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(result.current.error?.timestamp.getTime()).toBeLessThanOrEqual(after.getTime());
  });

  it('should capture error with context', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const testError = new Error('Context error');

    act(() => {
      result.current.captureError(testError, 'authentication');
    });

    expect(result.current.error?.message).toBe('Context error');
  });

  it('should return error info from captureError', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const testError = new Error('Return test');

    let errorInfo;
    act(() => {
      errorInfo = result.current.captureError(testError);
    });

    expect(errorInfo).toBeDefined();
    expect(errorInfo?.message).toBe('Return test');
  });

  it('should clear error', () => {
    const { result } = renderHook(() => useErrorBoundary());

    act(() => {
      result.current.captureError(new Error('Error to clear'));
    });
    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.clearError();
    });
    expect(result.current.error).toBeNull();
  });

  it('should retry with success', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const successCallback = vi.fn();

    act(() => {
      result.current.captureError(new Error('Initial error'));
    });
    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.retry(successCallback);
    });

    expect(successCallback).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
  });

  it('should retry and capture new error on failure', () => {
    const { result } = renderHook(() => useErrorBoundary());
    const failCallback = vi.fn(() => {
      throw new Error('Retry failed');
    });

    act(() => {
      result.current.retry(failCallback);
    });

    expect(failCallback).toHaveBeenCalledTimes(1);
    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toBe('Retry failed');
  });

  it('should handle multiple errors', () => {
    const { result } = renderHook(() => useErrorBoundary());

    act(() => {
      result.current.captureError(new Error('First error'));
    });
    expect(result.current.error?.message).toBe('First error');

    act(() => {
      result.current.captureError(new Error('Second error'));
    });
    expect(result.current.error?.message).toBe('Second error');
  });

  it('should log error in development mode', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    const consoleSpy = vi.spyOn(console, 'error');

    const { result } = renderHook(() => useErrorBoundary());

    act(() => {
      result.current.captureError(new Error('Dev error'), 'test context');
    });

    expect(consoleSpy).toHaveBeenCalled();
    process.env.NODE_ENV = originalEnv;
  });

  it('should provide all hook methods', () => {
    const { result } = renderHook(() => useErrorBoundary());

    expect(typeof result.current.captureError).toBe('function');
    expect(typeof result.current.clearError).toBe('function');
    expect(typeof result.current.retry).toBe('function');
  });
});
