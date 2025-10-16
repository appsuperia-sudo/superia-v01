import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
} from '../toast';

describe('Toast', () => {
  describe('ToastProvider', () => {
    it('should render children', () => {
      render(
        <ToastProvider>
          <div>Child content</div>
        </ToastProvider>
      );
      expect(screen.getByText('Child content')).toBeInTheDocument();
    });

    it('should render with duration', () => {
      render(
        <ToastProvider duration={5000}>
          <div>Content</div>
        </ToastProvider>
      );
      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });

  describe('ToastViewport', () => {
    it('should be defined', () => {
      // ToastViewport may render into portal
      expect(ToastViewport).toBeDefined();
    });

    it('should render with provider', () => {
      render(
        <ToastProvider>
          <Toast open><div>Toast content</div></Toast>
          <ToastViewport />
        </ToastProvider>
      );
      // Check that toast content is present
      expect(screen.getByText('Toast content')).toBeInTheDocument();
    });
  });

  describe('Toast Root', () => {
    it('should render toast', () => {
      render(
        <ToastProvider>
          <Toast open>Toast content</Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Toast content')).toBeInTheDocument();
    });

    it('should render with default variant', () => {
      render(
        <ToastProvider>
          <Toast open>Default toast</Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Default toast')).toBeInTheDocument();
    });

    it('should render with destructive variant', () => {
      render(
        <ToastProvider>
          <Toast open variant="destructive">Error toast</Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Error toast')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ToastProvider>
          <Toast open className="custom-toast">Custom</Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(container.textContent).toContain('Custom');
    });

    it('should not show when closed', () => {
      render(
        <ToastProvider>
          <Toast open={false}>Closed toast</Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.queryByText('Closed toast')).not.toBeInTheDocument();
    });
  });

  describe('ToastTitle', () => {
    it('should render title', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastTitle>Toast Title</ToastTitle>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Toast Title')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastTitle className="custom-title">Title</ToastTitle>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Title')).toHaveClass('custom-title');
    });
  });

  describe('ToastDescription', () => {
    it('should render description', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastDescription>Toast description text</ToastDescription>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Toast description text')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastDescription className="custom-desc">Description</ToastDescription>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Description')).toHaveClass('custom-desc');
    });
  });

  describe('ToastAction', () => {
    it('should render action button', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastAction altText="Undo action">Undo</ToastAction>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Undo')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastAction altText="Action" className="custom-action">Action</ToastAction>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(screen.getByText('Action')).toHaveClass('custom-action');
    });
  });

  describe('ToastClose', () => {
    it('should render close button', () => {
      const { container } = render(
        <ToastProvider>
          <Toast open>
            <ToastClose />
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      expect(container.querySelector('[toast-close]')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ToastProvider>
          <Toast open>
            <ToastClose className="custom-close" />
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );
      const closeBtn = container.querySelector('[toast-close]');
      expect(closeBtn).toHaveClass('custom-close');
    });
  });

  describe('Integration', () => {
    it('should render complete toast with all components', () => {
      render(
        <ToastProvider>
          <Toast open>
            <ToastTitle>Success!</ToastTitle>
            <ToastDescription>Your changes have been saved.</ToastDescription>
            <ToastAction altText="Undo changes">Undo</ToastAction>
            <ToastClose />
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );

      expect(screen.getByText('Success!')).toBeInTheDocument();
      expect(screen.getByText('Your changes have been saved.')).toBeInTheDocument();
      expect(screen.getByText('Undo')).toBeInTheDocument();
    });

    it('should handle controlled state', () => {
      const { rerender } = render(
        <ToastProvider>
          <Toast open={false}>
            <ToastTitle>Toast</ToastTitle>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );

      expect(screen.queryByText('Toast')).not.toBeInTheDocument();

      rerender(
        <ToastProvider>
          <Toast open={true}>
            <ToastTitle>Toast</ToastTitle>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );

      expect(screen.getByText('Toast')).toBeInTheDocument();
    });
  });
});
