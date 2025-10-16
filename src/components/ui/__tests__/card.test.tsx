import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../card';

describe('Card Components', () => {
  describe('Card', () => {
    it('should render card element', () => {
      const { container } = render(<Card>Card content</Card>);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply base card classes', () => {
      const { container } = render(<Card>Card</Card>);
      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('rounded-lg');
      expect(card.className).toContain('border');
      expect(card.className).toContain('bg-card');
    });

    it('should merge custom className', () => {
      const { container } = render(<Card className="custom-card">Card</Card>);
      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('custom-card');
    });
  });

  describe('CardHeader', () => {
    it('should render header element', () => {
      const { container } = render(<CardHeader>Header</CardHeader>);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply header classes', () => {
      const { container } = render(<CardHeader>Header</CardHeader>);
      const header = container.firstChild as HTMLElement;
      expect(header.className).toContain('flex');
      expect(header.className).toContain('flex-col');
      expect(header.className).toContain('p-6');
    });
  });

  describe('CardTitle', () => {
    it('should render title as h3', () => {
      render(<CardTitle>Title</CardTitle>);
      const title = screen.getByText('Title');
      expect(title.tagName).toBe('H3');
    });

    it('should apply title classes', () => {
      render(<CardTitle>Title</CardTitle>);
      const title = screen.getByText('Title');
      expect(title.className).toContain('text-2xl');
      expect(title.className).toContain('font-semibold');
    });
  });

  describe('CardDescription', () => {
    it('should render description as p', () => {
      render(<CardDescription>Description</CardDescription>);
      const desc = screen.getByText('Description');
      expect(desc.tagName).toBe('P');
    });

    it('should apply description classes', () => {
      render(<CardDescription>Description</CardDescription>);
      const desc = screen.getByText('Description');
      expect(desc.className).toContain('text-sm');
      expect(desc.className).toContain('text-muted-foreground');
    });
  });

  describe('CardContent', () => {
    it('should render content element', () => {
      const { container } = render(<CardContent>Content</CardContent>);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply content classes', () => {
      const { container } = render(<CardContent>Content</CardContent>);
      const content = container.firstChild as HTMLElement;
      expect(content.className).toContain('p-6');
      expect(content.className).toContain('pt-0');
    });
  });

  describe('CardFooter', () => {
    it('should render footer element', () => {
      const { container } = render(<CardFooter>Footer</CardFooter>);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply footer classes', () => {
      const { container } = render(<CardFooter>Footer</CardFooter>);
      const footer = container.firstChild as HTMLElement;
      expect(footer.className).toContain('flex');
      expect(footer.className).toContain('items-center');
      expect(footer.className).toContain('p-6');
    });
  });

  describe('Complete Card', () => {
    it('should render full card with all components', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Card Title</CardTitle>
            <CardDescription>Card Description</CardDescription>
          </CardHeader>
          <CardContent>Card Content</CardContent>
          <CardFooter>Card Footer</CardFooter>
        </Card>
      );

      expect(screen.getByText('Card Title')).toBeInTheDocument();
      expect(screen.getByText('Card Description')).toBeInTheDocument();
      expect(screen.getByText('Card Content')).toBeInTheDocument();
      expect(screen.getByText('Card Footer')).toBeInTheDocument();
    });
  });
});
