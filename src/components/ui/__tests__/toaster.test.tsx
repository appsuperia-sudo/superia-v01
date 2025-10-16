import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Toaster } from '../toaster';
import * as UseToast from '@/hooks/use-toast';

vi.mock('@/hooks/use-toast');

describe('Toaster', () => {
  it('should render toaster component', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    expect(container).toBeInTheDocument();
  });

  it('should render toast with title', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [{
        id: '1',
        title: 'Test Title',
      }],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    expect(container.textContent).toContain('Test Title');
  });

  it('should render toast with description', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [{
        id: '1',
        description: 'Test Description',
      }],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    expect(container.textContent).toContain('Test Description');
  });

  it('should render toast with both title and description', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [{
        id: '1',
        title: 'Success',
        description: 'Operation completed',
      }],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    expect(container.textContent).toContain('Success');
    expect(container.textContent).toContain('Operation completed');
  });

  it('should render multiple toasts', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [
        { id: '1', title: 'Toast 1' },
        { id: '2', title: 'Toast 2' },
        { id: '3', title: 'Toast 3' },
      ],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    expect(container.textContent).toContain('Toast 1');
    expect(container.textContent).toContain('Toast 2');
    expect(container.textContent).toContain('Toast 3');
  });

  it('should render empty when no toasts', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    // Toaster renders provider and viewport even with no toasts
    expect(container).toBeInTheDocument();
  });

  it('should render toast with action', () => {
    vi.mocked(UseToast.useToast).mockReturnValue({
      toasts: [{
        id: '1',
        title: 'Action Toast',
        action: <button>Undo</button>,
      }],
      toast: vi.fn(),
      dismiss: vi.fn(),
    });

    const { container } = render(<Toaster />);
    expect(container.textContent).toContain('Undo');
  });
});
