import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Alert, AlertTitle, AlertDescription } from '../alert';

describe('Alert Components', () => {
  describe('Alert', () => {
    it('should render alert with role', () => {
      render(<Alert>Alert content</Alert>);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should apply default variant', () => {
      render(<Alert>Default Alert</Alert>);
      const alert = screen.getByRole('alert');
      expect(alert.className).toContain('bg-background');
    });

    it('should apply destructive variant', () => {
      render(<Alert variant="destructive">Error Alert</Alert>);
      const alert = screen.getByRole('alert');
      expect(alert.className).toContain('border-destructive');
      expect(alert.className).toContain('text-destructive');
    });

    it('should merge custom className', () => {
      render(<Alert className="custom-alert">Alert</Alert>);
      const alert = screen.getByRole('alert');
      expect(alert.className).toContain('custom-alert');
    });

    it('should apply base alert classes', () => {
      render(<Alert>Alert</Alert>);
      const alert = screen.getByRole('alert');
      expect(alert.className).toContain('rounded-lg');
      expect(alert.className).toContain('border');
      expect(alert.className).toContain('p-4');
    });
  });

  describe('AlertTitle', () => {
    it('should render title as h5', () => {
      render(<AlertTitle>Alert Title</AlertTitle>);
      const title = screen.getByText('Alert Title');
      expect(title.tagName).toBe('H5');
    });

    it('should apply title classes', () => {
      render(<AlertTitle>Title</AlertTitle>);
      const title = screen.getByText('Title');
      expect(title.className).toContain('font-medium');
      expect(title.className).toContain('mb-1');
    });

    it('should merge custom className', () => {
      render(<AlertTitle className="custom-title">Title</AlertTitle>);
      const title = screen.getByText('Title');
      expect(title.className).toContain('custom-title');
    });
  });

  describe('AlertDescription', () => {
    it('should render description as div', () => {
      render(<AlertDescription>Description text</AlertDescription>);
      const desc = screen.getByText('Description text');
      expect(desc.tagName).toBe('DIV');
    });

    it('should apply description classes', () => {
      render(<AlertDescription>Description</AlertDescription>);
      const desc = screen.getByText('Description');
      expect(desc.className).toContain('text-sm');
    });

    it('should merge custom className', () => {
      render(<AlertDescription className="custom-desc">Description</AlertDescription>);
      const desc = screen.getByText('Description');
      expect(desc.className).toContain('custom-desc');
    });
  });

  describe('Complete Alert', () => {
    it('should render complete alert with all components', () => {
      render(
        <Alert>
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>Your action was completed successfully.</AlertDescription>
        </Alert>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Success')).toBeInTheDocument();
      expect(screen.getByText('Your action was completed successfully.')).toBeInTheDocument();
    });

    it('should render destructive alert', () => {
      render(
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Something went wrong.</AlertDescription>
        </Alert>
      );

      const alert = screen.getByRole('alert');
      expect(alert.className).toContain('border-destructive');
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong.')).toBeInTheDocument();
    });
  });
});
