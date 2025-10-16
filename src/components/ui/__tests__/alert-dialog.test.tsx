import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '../alert-dialog';

describe('AlertDialog', () => {
  describe('AlertDialog Root and Trigger', () => {
    it('should render trigger', () => {
      render(
        <AlertDialog>
          <AlertDialogTrigger>Open Alert</AlertDialogTrigger>
        </AlertDialog>
      );
      expect(screen.getByText('Open Alert')).toBeInTheDocument();
    });

    it('should render trigger as child', () => {
      render(
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button>Delete Account</button>
          </AlertDialogTrigger>
        </AlertDialog>
      );
      expect(screen.getByRole('button', { name: 'Delete Account' })).toBeInTheDocument();
    });
  });

  describe('AlertDialogContent', () => {
    it('should show content when open', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>Alert content</AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByText('Alert content')).toBeInTheDocument();
    });

    it('should not show content when closed', () => {
      render(
        <AlertDialog open={false}>
          <AlertDialogContent>Alert content</AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.queryByText('Alert content')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent className="custom-alert">Content</AlertDialogContent>
        </AlertDialog>
      );
      const customElement = document.body.querySelector('.custom-alert');
      expect(customElement).toBeInTheDocument();
    });
  });

  describe('AlertDialogHeader', () => {
    it('should render header', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogHeader>Header content</AlertDialogHeader>
          </AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByText('Header content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogHeader className="custom-header">Header</AlertDialogHeader>
          </AlertDialogContent>
        </AlertDialog>
      );
      const header = screen.getByText('Header');
      expect(header).toHaveClass('custom-header');
    });
  });

  describe('AlertDialogFooter', () => {
    it('should render footer', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogFooter>Footer content</AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByText('Footer content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogFooter className="custom-footer">Footer</AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
      const footer = screen.getByText('Footer');
      expect(footer).toHaveClass('custom-footer');
    });
  });

  describe('AlertDialogTitle', () => {
    it('should render title', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogTitle>Alert Title</AlertDialogTitle>
          </AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByText('Alert Title')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogTitle className="custom-title">Title</AlertDialogTitle>
          </AlertDialogContent>
        </AlertDialog>
      );
      const title = screen.getByText('Title');
      expect(title).toHaveClass('custom-title');
    });
  });

  describe('AlertDialogDescription', () => {
    it('should render description', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogDescription>This action cannot be undone</AlertDialogDescription>
          </AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByText('This action cannot be undone')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogDescription className="custom-desc">Description</AlertDialogDescription>
          </AlertDialogContent>
        </AlertDialog>
      );
      const desc = screen.getByText('Description');
      expect(desc).toHaveClass('custom-desc');
    });
  });

  describe('AlertDialogAction', () => {
    it('should render action button', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogAction>Continue</AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogAction className="custom-action">Confirm</AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      );
      const button = screen.getByRole('button', { name: 'Confirm' });
      expect(button).toHaveClass('custom-action');
    });
  });

  describe('AlertDialogCancel', () => {
    it('should render cancel button', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      );
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogCancel className="custom-cancel">No thanks</AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      );
      const button = screen.getByRole('button', { name: 'No thanks' });
      expect(button).toHaveClass('custom-cancel');
    });
  });

  describe('Integration', () => {
    it('should render complete alert dialog with all components', () => {
      render(
        <AlertDialog open>
          <AlertDialogTrigger>Open</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete your account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction>Continue</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );

      expect(screen.getByText('Are you absolutely sure?')).toBeInTheDocument();
      expect(screen.getByText(/This action cannot be undone/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    it('should handle controlled state', () => {
      const { rerender } = render(
        <AlertDialog open={false}>
          <AlertDialogContent>Content</AlertDialogContent>
        </AlertDialog>
      );

      expect(screen.queryByText('Content')).not.toBeInTheDocument();

      rerender(
        <AlertDialog open={true}>
          <AlertDialogContent>Content</AlertDialogContent>
        </AlertDialog>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should render with multiple actions', () => {
      render(
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogFooter>
              <AlertDialogCancel>Maybe later</AlertDialogCancel>
              <AlertDialogAction>Save draft</AlertDialogAction>
              <AlertDialogAction>Publish now</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );

      expect(screen.getByRole('button', { name: 'Maybe later' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Publish now' })).toBeInTheDocument();
    });
  });
});
