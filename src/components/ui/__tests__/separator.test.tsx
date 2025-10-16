import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Separator } from '../separator';

describe('Separator', () => {
  it('should render separator', () => {
    const { container } = render(<Separator />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('should apply horizontal orientation by default', () => {
    const { container } = render(<Separator />);
    const separator = container.firstChild as HTMLElement;
    expect(separator.className).toContain('h-[1px]');
    expect(separator.className).toContain('w-full');
  });

  it('should apply vertical orientation', () => {
    const { container } = render(<Separator orientation="vertical" />);
    const separator = container.firstChild as HTMLElement;
    expect(separator.className).toContain('h-full');
    expect(separator.className).toContain('w-[1px]');
  });

  it('should be decorative by default', () => {
    const { container } = render(<Separator />);
    const separator = container.firstChild as HTMLElement;
    expect(separator).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('should handle non-decorative separator', () => {
    const { container } = render(<Separator decorative={false} />);
    const separator = container.firstChild as HTMLElement;
    expect(separator).toBeInTheDocument();
  });

  it('should apply base separator classes', () => {
    const { container } = render(<Separator />);
    const separator = container.firstChild as HTMLElement;
    expect(separator.className).toContain('bg-border');
    expect(separator.className).toContain('shrink-0');
  });

  it('should merge custom className', () => {
    const { container } = render(<Separator className="custom-separator" />);
    const separator = container.firstChild as HTMLElement;
    expect(separator.className).toContain('custom-separator');
  });

  it('should handle horizontal orientation explicitly', () => {
    const { container } = render(<Separator orientation="horizontal" />);
    const separator = container.firstChild as HTMLElement;
    expect(separator).toHaveAttribute('data-orientation', 'horizontal');
    expect(separator.className).toContain('h-[1px]');
  });
});
