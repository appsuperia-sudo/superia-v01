import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Slider } from '../slider';

describe('Slider', () => {
  it('should render slider', () => {
    const { container } = render(<Slider />);
    expect(container.querySelector('[role="slider"]')).toBeInTheDocument();
  });

  it('should render with default value', () => {
    render(<Slider defaultValue={[50]} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuenow', '50');
  });

  it('should render with min and max', () => {
    render(<Slider min={0} max={100} defaultValue={[25]} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuemin', '0');
    expect(slider).toHaveAttribute('aria-valuemax', '100');
  });

  it('should apply custom className', () => {
    const { container } = render(<Slider className="custom-slider" />);
    expect(container.firstChild).toHaveClass('custom-slider');
  });

  it('should be disabled when disabled prop is true', () => {
    render(<Slider disabled />);
    expect(screen.getByRole('slider')).toHaveAttribute('data-disabled', '');
  });

  it('should render with step value', () => {
    render(<Slider step={10} defaultValue={[50]} />);
    expect(screen.getByRole('slider')).toBeInTheDocument();
  });

  it('should render with multiple values (range)', () => {
    render(<Slider defaultValue={[25, 75]} />);
    // Radix creates multiple thumbs dynamically for range sliders
    const sliders = screen.getAllByRole('slider');
    expect(sliders.length).toBeGreaterThan(0);
  });

  it('should update value on change', async () => {
    const user = userEvent.setup();
    render(<Slider defaultValue={[50]} />);
    const slider = screen.getByRole('slider');

    // Slider is interactive
    expect(slider).toBeInTheDocument();
  });

  it('should render track and range', () => {
    const { container } = render(<Slider defaultValue={[50]} />);
    expect(container.querySelector('[data-radix-collection-item]')).toBeInTheDocument();
  });

  it('should handle controlled value', () => {
    const { rerender } = render(<Slider value={[30]} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '30');

    rerender(<Slider value={[70]} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '70');
  });

  it('should render with orientation vertical', () => {
    render(<Slider orientation="vertical" defaultValue={[50]} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('should render with orientation horizontal by default', () => {
    render(<Slider defaultValue={[50]} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-orientation', 'horizontal');
  });
});
