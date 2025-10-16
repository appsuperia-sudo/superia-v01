import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from '../switch';

describe('Switch', () => {
  it('should render switch', () => {
    render(<Switch aria-label="Toggle feature" />);
    expect(screen.getByRole('switch')).toBeInTheDocument();
  });

  it('should apply base switch classes', () => {
    render(<Switch aria-label="Test" />);
    const switchEl = screen.getByRole('switch');
    expect(switchEl.className).toContain('h-6');
    expect(switchEl.className).toContain('w-11');
    expect(switchEl.className).toContain('rounded-full');
  });

  it('should handle checked state', async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Test" />);
    
    const switchEl = screen.getByRole('switch');
    await user.click(switchEl);
    
    expect(switchEl).toHaveAttribute('data-state', 'checked');
  });

  it('should handle unchecked state', () => {
    render(<Switch aria-label="Test" />);
    const switchEl = screen.getByRole('switch');
    expect(switchEl).toHaveAttribute('data-state', 'unchecked');
  });

  it('should handle disabled state', () => {
    render(<Switch disabled aria-label="Test" />);
    const switchEl = screen.getByRole('switch');
    expect(switchEl).toBeDisabled();
    expect(switchEl.className).toContain('disabled:opacity-50');
  });

  it('should merge custom className', () => {
    render(<Switch className="custom-switch" aria-label="Test" />);
    const switchEl = screen.getByRole('switch');
    expect(switchEl.className).toContain('custom-switch');
  });

  it('should handle controlled checked prop', () => {
    render(<Switch checked={true} aria-label="Test" />);
    const switchEl = screen.getByRole('switch');
    expect(switchEl).toHaveAttribute('data-state', 'checked');
  });

  it('should handle onCheckedChange callback', async () => {
    const user = userEvent.setup();
    let checkedValue = false;
    
    render(
      <Switch 
        aria-label="Test" 
        onCheckedChange={(checked) => { checkedValue = checked; }}
      />
    );
    
    const switchEl = screen.getByRole('switch');
    await user.click(switchEl);
    
    expect(checkedValue).toBe(true);
  });

  it('should render thumb element', () => {
    const { container } = render(<Switch aria-label="Test" />);
    const thumb = container.querySelector('[data-state]')?.querySelector('[class*="rounded-full"]');
    expect(thumb).toBeInTheDocument();
  });
});
