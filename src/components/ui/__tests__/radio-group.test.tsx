import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RadioGroup, RadioGroupItem } from '../radio-group';

describe('RadioGroup', () => {
  describe('RadioGroup Root', () => {
    it('should render radio group', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="1" />
        </RadioGroup>
      );
      expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <RadioGroup className="custom-radio-group">
          <RadioGroupItem value="1" />
        </RadioGroup>
      );
      expect(screen.getByRole('radiogroup')).toHaveClass('custom-radio-group');
    });

    it('should have grid layout', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="1" />
        </RadioGroup>
      );
      expect(screen.getByRole('radiogroup')).toHaveClass('grid', 'gap-2');
    });
  });

  describe('RadioGroupItem', () => {
    it('should render radio item', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="option1" id="opt1" />
        </RadioGroup>
      );
      expect(screen.getByRole('radio')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="1" className="custom-radio" />
        </RadioGroup>
      );
      expect(screen.getByRole('radio')).toHaveClass('custom-radio');
    });

    it('should have default styling', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="1" />
        </RadioGroup>
      );
      const radio = screen.getByRole('radio');
      expect(radio).toHaveClass('rounded-full', 'border', 'border-primary');
    });

    it('should be checked when selected', () => {
      render(
        <RadioGroup defaultValue="option1">
          <RadioGroupItem value="option1" />
          <RadioGroupItem value="option2" />
        </RadioGroup>
      );
      const radios = screen.getAllByRole('radio');
      expect(radios[0]).toBeChecked();
      expect(radios[1]).not.toBeChecked();
    });

    it('should be disabled when disabled prop is true', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="1" disabled />
        </RadioGroup>
      );
      expect(screen.getByRole('radio')).toBeDisabled();
    });
  });

  describe('RadioGroup Behavior', () => {
    it('should select radio on click', async () => {
      const user = userEvent.setup();
      render(
        <RadioGroup>
          <div>
            <RadioGroupItem value="option1" id="opt1" />
            <label htmlFor="opt1">Option 1</label>
          </div>
          <div>
            <RadioGroupItem value="option2" id="opt2" />
            <label htmlFor="opt2">Option 2</label>
          </div>
        </RadioGroup>
      );

      const radio2 = screen.getByRole('radio', { name: 'Option 2' });
      await user.click(radio2);

      expect(radio2).toBeChecked();
    });

    it('should call onValueChange when selection changes', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(
        <RadioGroup onValueChange={onValueChange}>
          <RadioGroupItem value="option1" id="opt1" />
          <RadioGroupItem value="option2" id="opt2" />
        </RadioGroup>
      );

      await user.click(screen.getAllByRole('radio')[0]);
      expect(onValueChange).toHaveBeenCalledWith('option1');

      await user.click(screen.getAllByRole('radio')[1]);
      expect(onValueChange).toHaveBeenCalledWith('option2');
    });

    it('should only allow one selection', async () => {
      const user = userEvent.setup();
      render(
        <RadioGroup>
          <RadioGroupItem value="1" id="r1" />
          <RadioGroupItem value="2" id="r2" />
          <RadioGroupItem value="3" id="r3" />
        </RadioGroup>
      );

      const radios = screen.getAllByRole('radio');

      await user.click(radios[0]);
      expect(radios[0]).toBeChecked();
      expect(radios[1]).not.toBeChecked();
      expect(radios[2]).not.toBeChecked();

      await user.click(radios[1]);
      expect(radios[0]).not.toBeChecked();
      expect(radios[1]).toBeChecked();
      expect(radios[2]).not.toBeChecked();
    });
  });

  describe('Integration', () => {
    it('should render complete radio group with labels', () => {
      render(
        <RadioGroup defaultValue="comfortable">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="default" id="r1" />
            <label htmlFor="r1">Default</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="comfortable" id="r2" />
            <label htmlFor="r2">Comfortable</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="compact" id="r3" />
            <label htmlFor="r3">Compact</label>
          </div>
        </RadioGroup>
      );

      expect(screen.getByRole('radio', { name: 'Default' })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'Comfortable' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Compact' })).toBeInTheDocument();
    });

    it('should handle controlled radio group', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      const { rerender } = render(
        <RadioGroup value="option1" onValueChange={onValueChange}>
          <RadioGroupItem value="option1" id="opt1" />
          <RadioGroupItem value="option2" id="opt2" />
        </RadioGroup>
      );

      expect(screen.getAllByRole('radio')[0]).toBeChecked();

      await user.click(screen.getAllByRole('radio')[1]);
      expect(onValueChange).toHaveBeenCalledWith('option2');

      rerender(
        <RadioGroup value="option2" onValueChange={onValueChange}>
          <RadioGroupItem value="option1" id="opt1" />
          <RadioGroupItem value="option2" id="opt2" />
        </RadioGroup>
      );

      expect(screen.getAllByRole('radio')[1]).toBeChecked();
    });

    it('should render disabled radio items', () => {
      render(
        <RadioGroup>
          <RadioGroupItem value="1" />
          <RadioGroupItem value="2" disabled />
          <RadioGroupItem value="3" />
        </RadioGroup>
      );

      const radios = screen.getAllByRole('radio');
      expect(radios[0]).not.toBeDisabled();
      expect(radios[1]).toBeDisabled();
      expect(radios[2]).not.toBeDisabled();
    });
  });
});
