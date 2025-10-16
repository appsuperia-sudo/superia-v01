import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Textarea } from '../textarea';

describe('Textarea', () => {
  it('should render textarea element', () => {
    render(<Textarea />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('should apply base textarea classes', () => {
    render(<Textarea />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.className).toContain('min-h-[80px]');
    expect(textarea.className).toContain('w-full');
    expect(textarea.className).toContain('rounded-md');
  });

  it('should handle placeholder', () => {
    render(<Textarea placeholder="Enter description" />);
    expect(screen.getByPlaceholderText('Enter description')).toBeInTheDocument();
  });

  it('should handle value prop', () => {
    render(<Textarea value="test value" readOnly />);
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(textarea.value).toBe('test value');
  });

  it('should handle onChange event', async () => {
    const user = userEvent.setup();
    let value = '';
    
    render(<Textarea onChange={(e) => { value = e.target.value; }} />);
    
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'hello');
    
    expect(value).toBe('hello');
  });

  it('should handle disabled state', () => {
    render(<Textarea disabled />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
    expect(textarea.className).toContain('disabled:opacity-50');
  });

  it('should merge custom className', () => {
    render(<Textarea className="custom-textarea" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.className).toContain('custom-textarea');
  });

  it('should handle required attribute', () => {
    render(<Textarea required />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeRequired();
  });

  it('should handle readOnly attribute', () => {
    render(<Textarea readOnly />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('readOnly');
  });

  it('should handle rows attribute', () => {
    render(<Textarea rows={5} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('rows', '5');
  });

  it('should handle maxLength attribute', () => {
    render(<Textarea maxLength={100} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('maxLength', '100');
  });
});
