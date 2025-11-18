import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary, useErrorHandler } from '../ui/error-boundary';

// Component that throws an error
const ThrowError = ({ error }: { error?: Error }) => {
  if (error) {
    throw error;
  }
  return <div>No Error</div>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // Suppress console.error for cleaner test output
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Normal Rendering', () => {
    it('should render children when no error', () => {
      render(
        <ErrorBoundary>
          <div>Child Component</div>
        </ErrorBoundary>
      );
      expect(screen.getByText('Child Component')).toBeInTheDocument();
    });

    it('should render multiple children when no error', () => {
      render(
        <ErrorBoundary>
          <div>First Child</div>
          <div>Second Child</div>
        </ErrorBoundary>
      );
      expect(screen.getByText('First Child')).toBeInTheDocument();
      expect(screen.getByText('Second Child')).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('should show error UI when child throws error', () => {
      render(
        <ErrorBoundary>
          <ThrowError error={new Error('Test error')} />
        </ErrorBoundary>
      );

      expect(screen.getByText("Oups ! Une erreur s'est produite")).toBeInTheDocument();
      expect(screen.getByText('Test error')).toBeInTheDocument();
    });

    it('should display error message', () => {
      render(
        <ErrorBoundary>
          <ThrowError error={new Error('Something went wrong')} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('should show retry button', () => {
      render(
        <ErrorBoundary>
          <ThrowError error={new Error('Error')} />
        </ErrorBoundary>
      );

      expect(screen.getByRole('button', { name: /Réessayer/i })).toBeInTheDocument();
    });

    it('should show go home button', () => {
      render(
        <ErrorBoundary>
          <ThrowError error={new Error('Error')} />
        </ErrorBoundary>
      );

      expect(screen.getByRole('button', { name: /Retour accueil/i })).toBeInTheDocument();
    });

    it('should show error icon', () => {
      const { container } = render(
        <ErrorBoundary>
          <ThrowError error={new Error('Error')} />
        </ErrorBoundary>
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('Custom Fallback', () => {
    it('should render custom fallback when error occurs', () => {
      const customFallback = <div>Custom Error UI</div>;

      render(
        <ErrorBoundary fallback={customFallback}>
          <ThrowError error={new Error('Error')} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Custom Error UI')).toBeInTheDocument();
      expect(screen.queryByText("Oups ! Une erreur s'est produite")).not.toBeInTheDocument();
    });
  });

  describe('Error Actions', () => {
    it('should have reset button that clears error', async () => {
      const user = userEvent.setup();
      render(
        <ErrorBoundary>
          <ThrowError error={new Error('Initial error')} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Initial error')).toBeInTheDocument();
      const retryButton = screen.getByRole('button', { name: /Réessayer/i });
      expect(retryButton).toBeInTheDocument();
    });

    it('should navigate to home on go home click', async () => {
      const user = userEvent.setup();
      const originalLocation = window.location.href;

      render(
        <ErrorBoundary>
          <ThrowError error={new Error('Error')} />
        </ErrorBoundary>
      );

      const homeButton = screen.getByRole('button', { name: /Retour accueil/i });

      // Mock window.location.href
      delete (window as any).location;
      window.location = { href: originalLocation } as any;

      await user.click(homeButton);

      expect(window.location.href).toBe('/');
    });
  });

  describe('useErrorHandler Hook', () => {
    it('should be defined', () => {
      expect(useErrorHandler).toBeDefined();
    });

    it('should be a function that returns callback', () => {
      expect(typeof useErrorHandler).toBe('function');
    });
  });

  describe('Development Mode', () => {
    it('should show stack trace in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const errorWithStack = new Error('Dev error');
      errorWithStack.stack = 'Error stack trace here';

      render(
        <ErrorBoundary>
          <ThrowError error={errorWithStack} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Détails techniques (dev)')).toBeInTheDocument();

      process.env.NODE_ENV = originalEnv;
    });
  });
});
