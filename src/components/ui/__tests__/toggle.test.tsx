import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toggle } from '../toggle';

describe('Toggle', () => {
  describe('Toggle Basic', () => {
    it('should render toggle button', () => {
      render(<Toggle>Toggle</Toggle>);
      expect(screen.getByRole('button', { name: 'Toggle' })).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(<Toggle className="custom-toggle">Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('custom-toggle');
    });

    it('should have default variant styling', () => {
      render(<Toggle>Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('bg-transparent');
    });

    it('should have default size styling', () => {
      render(<Toggle>Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('h-10', 'px-3');
    });
  });

  describe('Toggle Variants', () => {
    it('should render outline variant', () => {
      render(<Toggle variant="outline">Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('border', 'border-input');
    });

    it('should render default variant', () => {
      render(<Toggle variant="default">Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('bg-transparent');
    });
  });

  describe('Toggle Sizes', () => {
    it('should render small size', () => {
      render(<Toggle size="sm">Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('h-9', 'px-2.5');
    });

    it('should render default size', () => {
      render(<Toggle size="default">Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('h-10', 'px-3');
    });

    it('should render large size', () => {
      render(<Toggle size="lg">Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveClass('h-11', 'px-5');
    });
  });

  describe('Toggle States', () => {
    it('should toggle on click', async () => {
      const user = userEvent.setup();
      render(<Toggle>Toggle</Toggle>);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('data-state', 'off');

      await user.click(button);
      expect(button).toHaveAttribute('data-state', 'on');

      await user.click(button);
      expect(button).toHaveAttribute('data-state', 'off');
    });

    it('should be pressed when pressed prop is true', () => {
      render(<Toggle pressed>Toggle</Toggle>);
      expect(screen.getByRole('button')).toHaveAttribute('data-state', 'on');
    });

    it('should be disabled when disabled prop is true', () => {
      render(<Toggle disabled>Toggle</Toggle>);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should call onPressedChange when toggled', async () => {
      const user = userEvent.setup();
      const onPressedChange = vi.fn();
      render(<Toggle onPressedChange={onPressedChange}>Toggle</Toggle>);

      await user.click(screen.getByRole('button'));
      expect(onPressedChange).toHaveBeenCalledWith(true);

      await user.click(screen.getByRole('button'));
      expect(onPressedChange).toHaveBeenCalledWith(false);
    });
  });

  describe('Integration', () => {
    it('should render toggle with icon', () => {
      render(
        <Toggle>
          <svg data-testid="icon" />
          <span>Toggle Text</span>
        </Toggle>
      );
      expect(screen.getByTestId('icon')).toBeInTheDocument();
      expect(screen.getByText('Toggle Text')).toBeInTheDocument();
    });

    it('should render toggle with all props', () => {
      render(
        <Toggle variant="outline" size="lg" className="custom" pressed>
          Toggle
        </Toggle>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('border', 'h-11', 'px-5', 'custom');
      expect(button).toHaveAttribute('data-state', 'on');
    });

    it('should render controlled toggle', async () => {
      const user = userEvent.setup();
      const onPressedChange = vi.fn();

      const { rerender } = render(
        <Toggle pressed={false} onPressedChange={onPressedChange}>
          Toggle
        </Toggle>
      );

      expect(screen.getByRole('button')).toHaveAttribute('data-state', 'off');

      await user.click(screen.getByRole('button'));
      expect(onPressedChange).toHaveBeenCalledWith(true);

      rerender(
        <Toggle pressed={true} onPressedChange={onPressedChange}>
          Toggle
        </Toggle>
      );

      expect(screen.getByRole('button')).toHaveAttribute('data-state', 'on');
    });
  });
});
