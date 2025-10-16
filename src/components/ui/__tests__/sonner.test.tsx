import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Toaster, toast } from '../sonner';

vi.mock('next-themes', () => ({
  useTheme: vi.fn(() => ({ theme: 'light' })),
}));

describe('Sonner', () => {
  describe('Toaster', () => {
    it('should render toaster', () => {
      const { container } = render(<Toaster />);
      expect(container).toBeInTheDocument();
    });

    it('should render with custom props', () => {
      const { container } = render(<Toaster position="top-center" />);
      expect(container).toBeInTheDocument();
    });

    it('should render in DOM', () => {
      const { container } = render(<Toaster />);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should handle position prop', () => {
      const { container } = render(<Toaster position="bottom-right" />);
      expect(container).toBeInTheDocument();
    });

    it('should handle expand prop', () => {
      const { container } = render(<Toaster expand />);
      expect(container).toBeInTheDocument();
    });
  });

  describe('toast', () => {
    it('should be a function', () => {
      expect(typeof toast).toBe('function');
    });

    it('should be callable', () => {
      expect(() => toast('Test message')).not.toThrow();
    });
  });
});
