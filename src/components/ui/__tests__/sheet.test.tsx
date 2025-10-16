import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from '../sheet';

describe('Sheet', () => {
  describe('Sheet Root and Trigger', () => {
    it('should render sheet trigger', () => {
      render(
        <Sheet>
          <SheetTrigger>Open Sheet</SheetTrigger>
        </Sheet>
      );
      expect(screen.getByText('Open Sheet')).toBeInTheDocument();
    });

    it('should render trigger as child', () => {
      render(
        <Sheet>
          <SheetTrigger asChild>
            <button>Custom Trigger</button>
          </SheetTrigger>
        </Sheet>
      );
      expect(screen.getByRole('button', { name: 'Custom Trigger' })).toBeInTheDocument();
    });
  });

  describe('SheetContent', () => {
    it('should show content when open', () => {
      render(
        <Sheet open>
          <SheetContent>Sheet content here</SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Sheet content here')).toBeInTheDocument();
    });

    it('should render close button', () => {
      render(
        <Sheet open>
          <SheetContent>Content</SheetContent>
        </Sheet>
      );
      expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    });

    it('should render with default side (right)', () => {
      const { container } = render(
        <Sheet open>
          <SheetContent>Content</SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should render with side left', () => {
      render(
        <Sheet open>
          <SheetContent side="left">Left content</SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Left content')).toBeInTheDocument();
    });

    it('should render with side top', () => {
      render(
        <Sheet open>
          <SheetContent side="top">Top content</SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Top content')).toBeInTheDocument();
    });

    it('should render with side bottom', () => {
      render(
        <Sheet open>
          <SheetContent side="bottom">Bottom content</SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Bottom content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Sheet open>
          <SheetContent className="custom-sheet">Content</SheetContent>
        </Sheet>
      );
      const customElement = document.body.querySelector('.custom-sheet');
      expect(customElement).toBeInTheDocument();
    });
  });

  describe('SheetHeader', () => {
    it('should render header', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetHeader>Header content</SheetHeader>
          </SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Header content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetHeader className="custom-header">Header</SheetHeader>
          </SheetContent>
        </Sheet>
      );
      const header = screen.getByText('Header');
      expect(header).toHaveClass('custom-header');
    });
  });

  describe('SheetFooter', () => {
    it('should render footer', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetFooter>Footer content</SheetFooter>
          </SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Footer content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetFooter className="custom-footer">Footer</SheetFooter>
          </SheetContent>
        </Sheet>
      );
      const footer = screen.getByText('Footer');
      expect(footer).toHaveClass('custom-footer');
    });
  });

  describe('SheetTitle', () => {
    it('should render title', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetTitle>Sheet Title</SheetTitle>
          </SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Sheet Title')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetTitle className="custom-title">Title</SheetTitle>
          </SheetContent>
        </Sheet>
      );
      const title = screen.getByText('Title');
      expect(title).toHaveClass('custom-title');
    });
  });

  describe('SheetDescription', () => {
    it('should render description', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetDescription>Sheet description text</SheetDescription>
          </SheetContent>
        </Sheet>
      );
      expect(screen.getByText('Sheet description text')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Sheet open>
          <SheetContent>
            <SheetDescription className="custom-desc">Description</SheetDescription>
          </SheetContent>
        </Sheet>
      );
      const desc = screen.getByText('Description');
      expect(desc).toHaveClass('custom-desc');
    });
  });

  describe('Integration', () => {
    it('should render complete sheet with all components', () => {
      render(
        <Sheet open>
          <SheetTrigger>Open</SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>Edit Profile</SheetTitle>
              <SheetDescription>Make changes to your profile here</SheetDescription>
            </SheetHeader>
            <div>Form fields go here</div>
            <SheetFooter>
              <button>Save changes</button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      );

      expect(screen.getByText('Edit Profile')).toBeInTheDocument();
      expect(screen.getByText('Make changes to your profile here')).toBeInTheDocument();
      expect(screen.getByText('Form fields go here')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    });

    it('should handle controlled state', () => {
      const { rerender } = render(
        <Sheet open={false}>
          <SheetContent>Content</SheetContent>
        </Sheet>
      );

      expect(screen.queryByText('Content')).not.toBeInTheDocument();

      rerender(
        <Sheet open={true}>
          <SheetContent>Content</SheetContent>
        </Sheet>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });
});
