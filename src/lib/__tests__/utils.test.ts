import { describe, it, expect } from 'vitest';
import { cn } from '../utils';

describe('cn utility', () => {
  it('should merge single class', () => {
    const result = cn('text-red-500');
    expect(result).toBe('text-red-500');
  });

  it('should merge multiple classes', () => {
    const result = cn('text-red-500', 'bg-blue-200');
    expect(result).toContain('text-red-500');
    expect(result).toContain('bg-blue-200');
  });

  it('should handle conditional classes', () => {
    const isActive = true;
    const result = cn('base', isActive && 'active');
    expect(result).toContain('base');
    expect(result).toContain('active');
  });

  it('should filter out false values', () => {
    const isActive = false;
    const result = cn('base', isActive && 'active');
    expect(result).toBe('base');
    expect(result).not.toContain('active');
  });

  it('should merge conflicting tailwind classes', () => {
    const result = cn('p-4', 'p-6');
    expect(result).toBe('p-6');
  });

  it('should handle empty input', () => {
    const result = cn();
    expect(result).toBe('');
  });
});
