import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Progress } from '../progress';

describe('Progress', () => {
  it('should render progress bar', () => {
    const { container } = render(<Progress value={50} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('should apply base progress classes', () => {
    const { container } = render(<Progress value={50} />);
    const progress = container.firstChild as HTMLElement;
    expect(progress.className).toContain('h-4');
    expect(progress.className).toContain('w-full');
    expect(progress.className).toContain('rounded-full');
    expect(progress.className).toContain('bg-secondary');
  });

  it('should set progress value to 0%', () => {
    const { container } = render(<Progress value={0} />);
    const indicator = container.querySelector('[style]');
    expect(indicator).toHaveStyle({ transform: 'translateX(-100%)' });
  });

  it('should set progress value to 50%', () => {
    const { container } = render(<Progress value={50} />);
    const indicator = container.querySelector('[style]');
    expect(indicator).toHaveStyle({ transform: 'translateX(-50%)' });
  });

  it('should set progress value to 100%', () => {
    const { container } = render(<Progress value={100} />);
    const indicator = container.querySelector('[style]');
    expect(indicator).toHaveStyle({ transform: 'translateX(-0%)' });
  });

  it('should handle undefined value as 0', () => {
    const { container } = render(<Progress />);
    const indicator = container.querySelector('[style]');
    expect(indicator).toHaveStyle({ transform: 'translateX(-100%)' });
  });

  it('should merge custom className', () => {
    const { container } = render(<Progress value={50} className="custom-progress" />);
    const progress = container.firstChild as HTMLElement;
    expect(progress.className).toContain('custom-progress');
  });

  it('should render indicator with primary background', () => {
    const { container } = render(<Progress value={50} />);
    const indicator = container.querySelector('[class*="bg-primary"]');
    expect(indicator).toBeInTheDocument();
  });
});
