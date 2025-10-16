import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from '../checkbox';

describe('Checkbox', () => {
  it('should render checkbox', () => {
    render(<Checkbox aria-label="Accept terms" />);
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('should apply base checkbox classes', () => {
    render(<Checkbox aria-label="Test" />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox.className).toContain('h-4');
    expect(checkbox.className).toContain('w-4');
    expect(checkbox.className).toContain('rounded-sm');
  });

  it('should handle checked state', async () => {
    const user = userEvent.setup();
    render(<Checkbox aria-label="Test" />);
    
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    
    expect(checkbox).toHaveAttribute('data-state', 'checked');
  });

  it('should handle unchecked state', () => {
    render(<Checkbox aria-label="Test" />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('data-state', 'unchecked');
  });

  it('should handle disabled state', () => {
    render(<Checkbox disabled aria-label="Test" />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeDisabled();
    expect(checkbox.className).toContain('disabled:opacity-50');
  });

  it('should merge custom className', () => {
    render(<Checkbox className="custom-checkbox" aria-label="Test" />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox.className).toContain('custom-checkbox');
  });

  it('should handle controlled checked prop', () => {
    render(<Checkbox checked={true} aria-label="Test" />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('data-state', 'checked');
  });

  it('should handle onCheckedChange callback', async () => {
    const user = userEvent.setup();
    let checkedValue = false;
    
    render(
      <Checkbox 
        aria-label="Test" 
        onCheckedChange={(checked) => { checkedValue = checked as boolean; }}
      />
    );
    
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    
    expect(checkedValue).toBe(true);
  });
});
