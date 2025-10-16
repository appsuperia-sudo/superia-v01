import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
} from '../pagination';

describe('Pagination', () => {
  describe('Pagination Root', () => {
    it('should render navigation element', () => {
      const { container } = render(<Pagination />);
      expect(container.querySelector('nav[aria-label="pagination"]')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(<Pagination className="custom-pagination" />);
      expect(container.querySelector('nav')).toHaveClass('custom-pagination');
    });

    it('should render children', () => {
      render(
        <Pagination>
          <div>Child content</div>
        </Pagination>
      );
      expect(screen.getByText('Child content')).toBeInTheDocument();
    });
  });

  describe('PaginationContent', () => {
    it('should render ul element', () => {
      const { container } = render(<PaginationContent />);
      expect(container.querySelector('ul')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(<PaginationContent className="custom-content" />);
      expect(container.querySelector('ul')).toHaveClass('custom-content');
    });
  });

  describe('PaginationItem', () => {
    it('should render li element', () => {
      const { container } = render(<PaginationItem />);
      expect(container.querySelector('li')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(<PaginationItem className="custom-item" />);
      expect(container.querySelector('li')).toHaveClass('custom-item');
    });
  });

  describe('PaginationLink', () => {
    it('should render link element', () => {
      render(<PaginationLink href="/page/1">1</PaginationLink>);
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('should apply active state', () => {
      render(<PaginationLink isActive href="/page/1">1</PaginationLink>);
      const link = screen.getByText('1');
      expect(link).toHaveAttribute('aria-current', 'page');
    });

    it('should not have aria-current when not active', () => {
      render(<PaginationLink href="/page/1">1</PaginationLink>);
      const link = screen.getByText('1');
      expect(link).not.toHaveAttribute('aria-current');
    });

    it('should apply custom className', () => {
      render(<PaginationLink className="custom-link" href="/page/1">1</PaginationLink>);
      expect(screen.getByText('1')).toHaveClass('custom-link');
    });
  });

  describe('PaginationPrevious', () => {
    it('should render Previous link', () => {
      render(<PaginationPrevious href="/page/1" />);
      expect(screen.getByText('Previous')).toBeInTheDocument();
    });

    it('should have aria-label', () => {
      render(<PaginationPrevious href="/page/1" />);
      expect(screen.getByLabelText('Go to previous page')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(<PaginationPrevious className="custom-prev" href="/page/1" />);
      expect(screen.getByLabelText('Go to previous page')).toHaveClass('custom-prev');
    });
  });

  describe('PaginationNext', () => {
    it('should render Next link', () => {
      render(<PaginationNext href="/page/3" />);
      expect(screen.getByText('Next')).toBeInTheDocument();
    });

    it('should have aria-label', () => {
      render(<PaginationNext href="/page/3" />);
      expect(screen.getByLabelText('Go to next page')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(<PaginationNext className="custom-next" href="/page/3" />);
      expect(screen.getByLabelText('Go to next page')).toHaveClass('custom-next');
    });
  });

  describe('PaginationEllipsis', () => {
    it('should render ellipsis', () => {
      const { container } = render(<PaginationEllipsis />);
      expect(container.querySelector('[aria-hidden]')).toBeInTheDocument();
    });

    it('should have sr-only text', () => {
      render(<PaginationEllipsis />);
      expect(screen.getByText('More pages')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(<PaginationEllipsis className="custom-ellipsis" />);
      expect(container.querySelector('span')).toHaveClass('custom-ellipsis');
    });
  });

  describe('Integration', () => {
    it('should render complete pagination', () => {
      render(
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="/page/1" />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="/page/1">1</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink isActive href="/page/2">2</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="/page/3">3</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="/page/10">10</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="/page/3" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      );

      expect(screen.getByText('Previous')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('2')).toHaveAttribute('aria-current', 'page');
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('More pages')).toBeInTheDocument();
      expect(screen.getByText('Next')).toBeInTheDocument();
    });
  });
});
