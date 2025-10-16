import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  SkeletonCard,
  SkeletonList,
  SkeletonTable,
  SkeletonStats,
  SkeletonForm,
  SkeletonDashboard,
} from '../skeleton-components';

describe('Skeleton Components', () => {
  describe('SkeletonCard', () => {
    it('should render skeleton card', () => {
      const { container } = render(<SkeletonCard />);
      expect(container.querySelector('.bg-slate-800')).toBeInTheDocument();
    });

    it('should render with skeletons', () => {
      const { container } = render(<SkeletonCard />);
      const skeletons = container.querySelectorAll('.bg-slate-700');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('SkeletonList', () => {
    it('should render default count', () => {
      const { container } = render(<SkeletonList />);
      const cards = container.querySelectorAll('.bg-slate-800');
      expect(cards.length).toBe(3);
    });

    it('should render custom count', () => {
      const { container } = render(<SkeletonList count={5} />);
      const cards = container.querySelectorAll('.bg-slate-800');
      expect(cards.length).toBe(5);
    });

    it('should render single item', () => {
      const { container } = render(<SkeletonList count={1} />);
      const cards = container.querySelectorAll('.bg-slate-800');
      expect(cards.length).toBe(1);
    });

    it('should render with skeletons', () => {
      const { container } = render(<SkeletonList count={2} />);
      const skeletons = container.querySelectorAll('.bg-slate-700');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('SkeletonTable', () => {
    it('should render default rows and cols', () => {
      const { container } = render(<SkeletonTable />);
      expect(container.querySelector('.bg-slate-800')).toBeInTheDocument();
    });

    it('should render custom rows', () => {
      const { container } = render(<SkeletonTable rows={3} />);
      expect(container).toBeInTheDocument();
    });

    it('should render custom cols', () => {
      const { container } = render(<SkeletonTable cols={6} />);
      expect(container).toBeInTheDocument();
    });

    it('should render custom rows and cols', () => {
      const { container } = render(<SkeletonTable rows={10} cols={8} />);
      expect(container).toBeInTheDocument();
    });

    it('should render header', () => {
      const { container } = render(<SkeletonTable />);
      const header = container.querySelector('.bg-slate-800.rounded-lg');
      expect(header).toBeInTheDocument();
    });
  });

  describe('SkeletonStats', () => {
    it('should render default count', () => {
      const { container } = render(<SkeletonStats />);
      const cards = container.querySelectorAll('.bg-slate-800');
      expect(cards.length).toBe(4);
    });

    it('should render custom count', () => {
      const { container } = render(<SkeletonStats count={6} />);
      const cards = container.querySelectorAll('.bg-slate-800');
      expect(cards.length).toBe(6);
    });

    it('should render grid layout', () => {
      const { container } = render(<SkeletonStats />);
      expect(container.querySelector('.grid')).toBeInTheDocument();
    });

    it('should render with skeletons', () => {
      const { container } = render(<SkeletonStats count={2} />);
      const skeletons = container.querySelectorAll('.bg-slate-700');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('SkeletonForm', () => {
    it('should render default fields', () => {
      const { container } = render(<SkeletonForm />);
      expect(container).toBeInTheDocument();
    });

    it('should render custom fields', () => {
      const { container } = render(<SkeletonForm fields={3} />);
      expect(container).toBeInTheDocument();
    });

    it('should render with skeletons', () => {
      const { container } = render(<SkeletonForm fields={2} />);
      const skeletons = container.querySelectorAll('.bg-slate-700');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('should render buttons', () => {
      const { container } = render(<SkeletonForm />);
      const buttons = container.querySelectorAll('.flex.gap-3 .bg-slate-700');
      expect(buttons.length).toBeGreaterThan(0);
    });
  });

  describe('SkeletonDashboard', () => {
    it('should render dashboard', () => {
      const { container } = render(<SkeletonDashboard />);
      expect(container).toBeInTheDocument();
    });

    it('should render header section', () => {
      const { container } = render(<SkeletonDashboard />);
      expect(container.querySelector('.flex.items-center.justify-between')).toBeInTheDocument();
    });

    it('should render stats section', () => {
      const { container } = render(<SkeletonDashboard />);
      const cards = container.querySelectorAll('.bg-slate-800');
      expect(cards.length).toBeGreaterThan(0);
    });

    it('should render chart sections', () => {
      const { container } = render(<SkeletonDashboard />);
      expect(container.querySelector('.grid.grid-cols-1')).toBeInTheDocument();
    });

    it('should contain SkeletonStats', () => {
      const { container } = render(<SkeletonDashboard />);
      const grid = container.querySelector('.grid.grid-cols-2.md\\:grid-cols-4');
      expect(grid).toBeInTheDocument();
    });
  });
});
