import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import NotFound from '../NotFound';

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('NotFound Page', () => {
  it('should render 404 title', () => {
    renderWithRouter(<NotFound />);
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('should render page not found message', () => {
    renderWithRouter(<NotFound />);
    expect(screen.getByText('Page non trouvée')).toBeInTheDocument();
  });

  it('should render explanation message', () => {
    renderWithRouter(<NotFound />);
    expect(screen.getByText(/La page que vous recherchez/)).toBeInTheDocument();
  });

  it('should render emoji icon', () => {
    renderWithRouter(<NotFound />);
    expect(screen.getByText('🚫')).toBeInTheDocument();
  });

  it('should render home button', () => {
    renderWithRouter(<NotFound />);
    expect(screen.getByRole('button', { name: /Retour à l'accueil/i })).toBeInTheDocument();
  });

  it('should have link to home page', () => {
    renderWithRouter(<NotFound />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/');
  });

  it('should render home icon in button', () => {
    const { container } = renderWithRouter(<NotFound />);
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    // Check that SVG icon is present
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });
});
