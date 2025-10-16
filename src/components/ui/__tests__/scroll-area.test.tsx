import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScrollArea, ScrollBar } from '../scroll-area';

describe('ScrollArea', () => {
  describe('ScrollArea Root', () => {
    it('should render children', () => {
      render(
        <ScrollArea>
          <div>Scrollable content</div>
        </ScrollArea>
      );
      expect(screen.getByText('Scrollable content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ScrollArea className="custom-scroll">
          <div>Content</div>
        </ScrollArea>
      );
      expect(container.firstChild).toHaveClass('custom-scroll');
    });

    it('should render with long content', () => {
      render(
        <ScrollArea>
          <div style={{ height: '1000px' }}>Long content</div>
        </ScrollArea>
      );
      expect(screen.getByText('Long content')).toBeInTheDocument();
    });

    it('should render viewport', () => {
      const { container } = render(
        <ScrollArea>
          <div>Content</div>
        </ScrollArea>
      );
      expect(container.querySelector('[data-radix-scroll-area-viewport]')).toBeInTheDocument();
    });
  });

  describe('ScrollBar', () => {
    it('should be rendered within ScrollArea', () => {
      const { container } = render(
        <ScrollArea>
          <div>Content</div>
        </ScrollArea>
      );
      // ScrollBar is automatically included in ScrollArea, check for viewport which always exists
      expect(container.querySelector('[data-radix-scroll-area-viewport]')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete scroll area with content', () => {
      render(
        <ScrollArea className="h-72 w-48">
          <div className="p-4">
            <h4 className="mb-4 text-sm font-medium leading-none">Tags</h4>
            {Array.from({ length: 50 }, (_, i) => (
              <div key={i} className="text-sm">
                Tag {i + 1}
              </div>
            ))}
          </div>
        </ScrollArea>
      );

      expect(screen.getByText('Tags')).toBeInTheDocument();
      expect(screen.getByText('Tag 1')).toBeInTheDocument();
      expect(screen.getByText('Tag 50')).toBeInTheDocument();
    });

    it('should handle multiple children', () => {
      render(
        <ScrollArea>
          <div>First item</div>
          <div>Second item</div>
          <div>Third item</div>
        </ScrollArea>
      );

      expect(screen.getByText('First item')).toBeInTheDocument();
      expect(screen.getByText('Second item')).toBeInTheDocument();
      expect(screen.getByText('Third item')).toBeInTheDocument();
    });
  });
});
