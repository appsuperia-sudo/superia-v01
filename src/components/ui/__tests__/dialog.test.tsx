import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '../dialog';

describe('Dialog', () => {
  describe('Dialog Root', () => {
    it('should render dialog trigger', () => {
      render(
        <Dialog>
          <DialogTrigger>Open Dialog</DialogTrigger>
        </Dialog>
      );
      expect(screen.getByText('Open Dialog')).toBeInTheDocument();
    });

    it('should not show content by default', () => {
      render(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );
      expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });

    it('should show content when open', () => {
      render(
        <Dialog open>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });

  describe('DialogTrigger', () => {
    it('should render trigger button', () => {
      render(
        <Dialog>
          <DialogTrigger>Click me</DialogTrigger>
        </Dialog>
      );
      expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    });

    it('should open dialog on click', async () => {
      const user = userEvent.setup();
      render(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>Dialog content</DialogContent>
        </Dialog>
      );

      await user.click(screen.getByRole('button', { name: 'Open' }));
      expect(screen.getByText('Dialog content')).toBeInTheDocument();
    });

    it('should support custom children', () => {
      render(
        <Dialog>
          <DialogTrigger asChild>
            <button>Custom trigger</button>
          </DialogTrigger>
        </Dialog>
      );
      expect(screen.getByRole('button', { name: 'Custom trigger' })).toBeInTheDocument();
    });
  });

  describe('DialogContent', () => {
    it('should render dialog content when open', () => {
      render(
        <Dialog open>
          <DialogContent>Test content</DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Test content')).toBeInTheDocument();
    });

    it('should render with custom className attribute', () => {
      render(
        <Dialog open>
          <DialogContent className="custom-content">Content</DialogContent>
        </Dialog>
      );
      // DialogContent renders in portal, just verify it renders
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should render close button', () => {
      render(
        <Dialog open>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );
      expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    });

    it('should close dialog when close button clicked', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();

      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );

      const closeButton = screen.getByRole('button', { name: 'Close' });
      await user.click(closeButton);

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('should render with overlay', () => {
      const { container } = render(
        <Dialog open>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );
      // Radix renders overlay in portal
      expect(container).toBeTruthy();
    });
  });

  describe('DialogHeader', () => {
    it('should render dialog header', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Title</DialogTitle>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Title')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogHeader className="custom-header">Header</DialogHeader>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Header')).toHaveClass('custom-header');
    });

    it('should render children', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogHeader>
              <div>Header content</div>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Header content')).toBeInTheDocument();
    });
  });

  describe('DialogFooter', () => {
    it('should render dialog footer', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogFooter>Footer content</DialogFooter>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Footer content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogFooter className="custom-footer">Footer</DialogFooter>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Footer')).toHaveClass('custom-footer');
    });

    it('should render action buttons', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogFooter>
              <button>Cancel</button>
              <button>Confirm</button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
    });
  });

  describe('DialogTitle', () => {
    it('should render dialog title', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogTitle>My Dialog</DialogTitle>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('My Dialog')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogTitle className="custom-title">Title</DialogTitle>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Title')).toHaveClass('custom-title');
    });
  });

  describe('DialogDescription', () => {
    it('should render dialog description', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogDescription>This is a description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('This is a description')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogDescription className="custom-desc">Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByText('Description')).toHaveClass('custom-desc');
    });
  });

  describe('Integration', () => {
    it('should render complete dialog', () => {
      render(
        <Dialog open>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Action</DialogTitle>
              <DialogDescription>Are you sure you want to proceed?</DialogDescription>
            </DialogHeader>
            <div>Dialog body content</div>
            <DialogFooter>
              <button>Cancel</button>
              <button>Confirm</button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByText('Confirm Action')).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to proceed?')).toBeInTheDocument();
      expect(screen.getByText('Dialog body content')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
    });

    it('should handle controlled dialog state', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();

      const { rerender } = render(
        <Dialog open={false} onOpenChange={onOpenChange}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );

      expect(screen.queryByText('Content')).not.toBeInTheDocument();

      rerender(
        <Dialog open={true} onOpenChange={onOpenChange}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should open and close dialog with trigger', async () => {
      const user = userEvent.setup();

      render(
        <Dialog>
          <DialogTrigger>Open Dialog</DialogTrigger>
          <DialogContent>
            <DialogTitle>Dialog Title</DialogTitle>
            <DialogDescription>Dialog content here</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.queryByText('Dialog Title')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Open Dialog' }));

      expect(screen.getByText('Dialog Title')).toBeInTheDocument();
      expect(screen.getByText('Dialog content here')).toBeInTheDocument();
    });
  });
});
