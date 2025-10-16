import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
} from '../breadcrumb';

describe('Breadcrumb', () => {
  describe('Breadcrumb Root', () => {
    it('should render nav element', () => {
      render(<Breadcrumb />);
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('should have breadcrumb aria-label', () => {
      render(<Breadcrumb />);
      expect(screen.getByRole('navigation')).toHaveAttribute('aria-label', 'breadcrumb');
    });

    it('should apply custom className', () => {
      render(<Breadcrumb className="custom-breadcrumb" />);
      expect(screen.getByRole('navigation')).toHaveClass('custom-breadcrumb');
    });
  });

  describe('BreadcrumbList', () => {
    it('should render ordered list', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList />
        </Breadcrumb>
      );
      expect(screen.getByRole('list')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList className="custom-list" />
        </Breadcrumb>
      );
      expect(screen.getByRole('list')).toHaveClass('custom-list');
    });

    it('should have default styling', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList />
        </Breadcrumb>
      );
      expect(screen.getByRole('list')).toHaveClass('flex', 'items-center');
    });
  });

  describe('BreadcrumbItem', () => {
    it('should render list item', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>Item</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('Item')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="custom-item">Item</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      const item = container.querySelector('.custom-item');
      expect(item).toBeInTheDocument();
    });
  });

  describe('BreadcrumbLink', () => {
    it('should render link', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    });

    it('should have href attribute', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByRole('link')).toHaveAttribute('href', '/dashboard');
    });

    it('should apply custom className', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="custom-link">
                Link
              </BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByRole('link')).toHaveClass('custom-link');
    });
  });

  describe('BreadcrumbPage', () => {
    it('should render current page', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Current Page</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('Current Page')).toBeInTheDocument();
    });

    it('should have aria-current="page"', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Page</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('Page')).toHaveAttribute('aria-current', 'page');
    });

    it('should be aria-disabled', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Page</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('Page')).toHaveAttribute('aria-disabled', 'true');
    });

    it('should apply custom className', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage className="custom-page">Page</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('Page')).toHaveClass('custom-page');
    });
  });

  describe('BreadcrumbSeparator', () => {
    it('should render default chevron separator', () => {
      const { container } = render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbSeparator />
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('should render custom separator', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbSeparator>/</BreadcrumbSeparator>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('/')).toBeInTheDocument();
    });

    it('should have presentation role', () => {
      const { container } = render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbSeparator />
          </BreadcrumbList>
        </Breadcrumb>
      );
      const separator = container.querySelector('[role="presentation"]');
      expect(separator).toBeInTheDocument();
    });

    it('should be aria-hidden', () => {
      const { container } = render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbSeparator />
          </BreadcrumbList>
        </Breadcrumb>
      );
      const separator = container.querySelector('[aria-hidden="true"]');
      expect(separator).toBeInTheDocument();
    });
  });

  describe('BreadcrumbEllipsis', () => {
    it('should render ellipsis icon', () => {
      const { container } = render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbEllipsis />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('should have sr-only text', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbEllipsis />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(screen.getByText('More')).toHaveClass('sr-only');
    });

    it('should apply custom className', () => {
      const { container } = render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbEllipsis className="custom-ellipsis" />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
      expect(container.querySelector('.custom-ellipsis')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete breadcrumb', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/docs">Docs</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Components</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );

      expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Docs' })).toBeInTheDocument();
      expect(screen.getByText('Components')).toHaveAttribute('aria-current', 'page');
    });

    it('should render breadcrumb with ellipsis', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbEllipsis />
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Current</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );

      expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
      expect(screen.getByText('More')).toBeInTheDocument();
      expect(screen.getByText('Current')).toBeInTheDocument();
    });

    it('should render with custom separators', () => {
      render(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>→</BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbPage>Page</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );

      expect(screen.getByText('→')).toBeInTheDocument();
    });
  });
});
