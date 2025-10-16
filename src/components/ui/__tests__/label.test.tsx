import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Label } from '../label';

describe('Label', () => {
  it('should render label element', () => {
    render(<Label>Label Text</Label>);
    expect(screen.getByText('Label Text')).toBeInTheDocument();
  });

  it('should apply base label classes', () => {
    render(<Label>Label</Label>);
    const label = screen.getByText('Label');
    expect(label.className).toContain('text-sm');
    expect(label.className).toContain('font-medium');
  });

  it('should merge custom className', () => {
    render(<Label className="custom-label">Label</Label>);
    const label = screen.getByText('Label');
    expect(label.className).toContain('custom-label');
  });

  it('should handle htmlFor attribute', () => {
    render(<Label htmlFor="input-id">Label</Label>);
    const label = screen.getByText('Label');
    expect(label).toHaveAttribute('for', 'input-id');
  });

  it('should work with input element', () => {
    render(
      <div>
        <Label htmlFor="test-input">Test Label</Label>
        <input id="test-input" type="text" />
      </div>
    );
    
    const label = screen.getByText('Test Label');
    const input = document.getElementById('test-input');
    
    expect(label).toHaveAttribute('for', 'test-input');
    expect(input).toBeInTheDocument();
  });
});
