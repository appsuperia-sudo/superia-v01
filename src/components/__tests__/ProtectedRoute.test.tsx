import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ProtectedRoute } from '../ProtectedRoute';
import * as AuthContext from '@/contexts/AuthContext';

vi.mock('@/contexts/AuthContext');

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Loading State', () => {
    it('should show loading spinner when loading', () => {
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: null,
        loading: true,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });

      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Vérification authentification...')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('should render loader component when loading', () => {
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: null,
        loading: true,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });

      const { container } = renderWithRouter(
        <ProtectedRoute>
          <div>Content</div>
        </ProtectedRoute>
      );

      expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    });
  });

  describe('Authenticated State', () => {
    it('should render children when user is authenticated', () => {
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: { id: '123', email: 'test@example.com' },
        loading: false,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });

      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('should render complex children when authenticated', () => {
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: { id: '123', email: 'user@test.com' },
        loading: false,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });

      renderWithRouter(
        <ProtectedRoute>
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back!</p>
          </div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Welcome back!')).toBeInTheDocument();
    });
  });

  describe('Unauthenticated State', () => {
    it('should redirect to login when user is not authenticated', () => {
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: null,
        loading: false,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });

      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('should not render children when not authenticated', () => {
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: null,
        loading: false,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });

      renderWithRouter(
        <ProtectedRoute>
          <div>Secret Page</div>
        </ProtectedRoute>
      );

      expect(screen.queryByText('Secret Page')).not.toBeInTheDocument();
    });
  });

  describe('State Transitions', () => {
    it('should transition from loading to authenticated', () => {
      const { rerender } = render(
        <BrowserRouter>
          <ProtectedRoute>
            <div>Content</div>
          </ProtectedRoute>
        </BrowserRouter>
      );

      // Initially loading
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: null,
        loading: true,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });
      rerender(
        <BrowserRouter>
          <ProtectedRoute>
            <div>Content</div>
          </ProtectedRoute>
        </BrowserRouter>
      );
      expect(screen.getByText('Vérification authentification...')).toBeInTheDocument();

      // Then authenticated
      vi.mocked(AuthContext.useAuth).mockReturnValue({
        user: { id: '1', email: 'test@example.com' },
        loading: false,
        signIn: vi.fn(),
        signOut: vi.fn(),
        signUp: vi.fn(),
      });
      rerender(
        <BrowserRouter>
          <ProtectedRoute>
            <div>Content</div>
          </ProtectedRoute>
        </BrowserRouter>
      );
      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });
});
