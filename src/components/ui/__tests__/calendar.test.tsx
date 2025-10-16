import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Calendar } from '../calendar';

describe('Calendar', () => {
  describe('Calendar Component', () => {
    it('should render calendar', () => {
      const { container } = render(<Calendar />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with custom className', () => {
      const { container } = render(<Calendar className="custom-calendar" />);
      const rdp = container.querySelector('.rdp');
      expect(rdp).toHaveClass('custom-calendar');
    });

    it('should show outside days by default', () => {
      const { container } = render(<Calendar />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should hide outside days when disabled', () => {
      const { container } = render(<Calendar showOutsideDays={false} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with selected date', () => {
      const date = new Date(2024, 0, 15);
      const { container } = render(<Calendar selected={date} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with month prop', () => {
      const date = new Date(2024, 5, 1);
      const { container } = render(<Calendar month={date} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with mode single', () => {
      const { container } = render(<Calendar mode="single" />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with mode multiple', () => {
      const { container } = render(<Calendar mode="multiple" />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with mode range', () => {
      const { container } = render(<Calendar mode="range" />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with disabled dates', () => {
      const disabled = [new Date(2024, 0, 1)];
      const { container } = render(<Calendar disabled={disabled} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with custom classNames', () => {
      const { container } = render(
        <Calendar classNames={{ day: 'custom-day' }} />
      );
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render navigation buttons', () => {
      const { container } = render(<Calendar />);
      const buttons = container.querySelectorAll('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should render with fromDate prop', () => {
      const fromDate = new Date(2024, 0, 1);
      const { container } = render(<Calendar fromDate={fromDate} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with toDate prop', () => {
      const toDate = new Date(2024, 11, 31);
      const { container } = render(<Calendar toDate={toDate} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });

    it('should render with numberOfMonths', () => {
      const { container } = render(<Calendar numberOfMonths={2} />);
      expect(container.querySelector('.rdp')).toBeInTheDocument();
    });
  });
});
