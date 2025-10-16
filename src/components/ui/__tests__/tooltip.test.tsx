import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '../tooltip';

describe('Tooltip', () => {
  describe('TooltipProvider', () => {
    it('should render children', () => {
      render(
        <TooltipProvider>
          <div>Child content</div>
        </TooltipProvider>
      );
      expect(screen.getByText('Child content')).toBeInTheDocument();
    });

    it('should render with delayDuration', () => {
      render(
        <TooltipProvider delayDuration={200}>
          <div>Child content</div>
        </TooltipProvider>
      );
      expect(screen.getByText('Child content')).toBeInTheDocument();
    });
  });

  describe('Tooltip and TooltipTrigger', () => {
    it('should render trigger', () => {
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(screen.getByText('Hover me')).toBeInTheDocument();
    });

    it('should render trigger as child component', () => {
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button>Custom button</button>
            </TooltipTrigger>
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(screen.getByRole('button', { name: 'Custom button' })).toBeInTheDocument();
    });
  });

  describe('TooltipContent', () => {
    it('should show content when open', () => {
      const { container } = render(
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      // Tooltip may render multiple times in Radix, check it exists
      expect(container.textContent).toContain('Tooltip text');
    });

    it('should not show content when closed', () => {
      render(
        <TooltipProvider>
          <Tooltip open={false}>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(screen.queryByText('Tooltip text')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent className="custom-tooltip">Custom content</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      const tooltips = container.querySelectorAll('.custom-tooltip');
      expect(tooltips.length).toBeGreaterThan(0);
    });

    it('should use default sideOffset', () => {
      const { container } = render(
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Default offset</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(container.textContent).toContain('Default offset');
    });

    it('should accept custom sideOffset', () => {
      const { container } = render(
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent sideOffset={10}>Custom offset</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(container.textContent).toContain('Custom offset');
    });

    it('should render with side prop', () => {
      const { container } = render(
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent side="top">Top tooltip</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(container.textContent).toContain('Top tooltip');
    });

    it('should render with align prop', () => {
      const { container } = render(
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent align="center">Centered tooltip</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
      expect(container.textContent).toContain('Centered tooltip');
    });
  });

  describe('Integration', () => {
    it('should render complete tooltip with all components', () => {
      const { container } = render(
        <TooltipProvider delayDuration={0}>
          <Tooltip open>
            <TooltipTrigger asChild>
              <button>Action button</button>
            </TooltipTrigger>
            <TooltipContent side="right" align="start" className="custom-class">
              This is a helpful tooltip
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );

      expect(screen.getByRole('button', { name: 'Action button' })).toBeInTheDocument();
      expect(container.textContent).toContain('This is a helpful tooltip');
    });

    it('should handle controlled state', () => {
      const { rerender, container } = render(
        <TooltipProvider>
          <Tooltip open={false}>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Controlled text</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );

      expect(screen.queryByText('Controlled text')).not.toBeInTheDocument();

      rerender(
        <TooltipProvider>
          <Tooltip open={true}>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Controlled text</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );

      expect(container.textContent).toContain('Controlled text');
    });
  });
});
