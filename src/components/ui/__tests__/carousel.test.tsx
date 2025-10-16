import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '../carousel';

vi.mock('embla-carousel-react', () => ({
  default: () => [vi.fn(), null],
}));

describe('Carousel', () => {
  describe('Carousel Root', () => {
    it('should render carousel', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>Item 1</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <Carousel className="custom-carousel">
          <CarouselContent>
            <CarouselItem>Item</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container.querySelector('.custom-carousel')).toBeInTheDocument();
    });

    it('should render with horizontal orientation', () => {
      const { container } = render(
        <Carousel orientation="horizontal">
          <CarouselContent>
            <CarouselItem>Item</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container).toBeInTheDocument();
    });

    it('should render with vertical orientation', () => {
      const { container } = render(
        <Carousel orientation="vertical">
          <CarouselContent>
            <CarouselItem>Item</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container).toBeInTheDocument();
    });
  });

  describe('CarouselContent', () => {
    it('should render content', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>Content</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent className="custom-content">
            <CarouselItem>Content</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container.querySelector('.custom-content')).toBeInTheDocument();
    });
  });

  describe('CarouselItem', () => {
    it('should render item', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>Item content</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container.textContent).toContain('Item content');
    });

    it('should apply custom className', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem className="custom-item">Item</CarouselItem>
          </CarouselContent>
        </Carousel>
      );
      expect(container.querySelector('.custom-item')).toBeInTheDocument();
    });
  });

  describe('CarouselPrevious', () => {
    it('should render previous button', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>Item</CarouselItem>
          </CarouselContent>
          <CarouselPrevious />
        </Carousel>
      );
      expect(container.querySelector('button')).toBeInTheDocument();
    });
  });

  describe('CarouselNext', () => {
    it('should render next button', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>Item</CarouselItem>
          </CarouselContent>
          <CarouselNext />
        </Carousel>
      );
      expect(container.querySelector('button')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete carousel', () => {
      const { container } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>Slide 1</CarouselItem>
            <CarouselItem>Slide 2</CarouselItem>
            <CarouselItem>Slide 3</CarouselItem>
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      );

      expect(container.textContent).toContain('Slide 1');
      expect(container.textContent).toContain('Slide 2');
      expect(container.textContent).toContain('Slide 3');
    });
  });
});
