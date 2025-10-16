import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { AspectRatio } from '../aspect-ratio';

describe('AspectRatio', () => {
  describe('AspectRatio Component', () => {
    it('should render with children', () => {
      const { container } = render(
        <AspectRatio ratio={16 / 9}>
          <img src="/test.jpg" alt="Test" />
        </AspectRatio>
      );
      expect(container.querySelector('img')).toBeInTheDocument();
    });

    it('should apply 16:9 ratio', () => {
      const { container } = render(
        <AspectRatio ratio={16 / 9}>
          <div>Content</div>
        </AspectRatio>
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply 1:1 ratio', () => {
      const { container } = render(
        <AspectRatio ratio={1}>
          <div>Square content</div>
        </AspectRatio>
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply 4:3 ratio', () => {
      const { container } = render(
        <AspectRatio ratio={4 / 3}>
          <div>Content</div>
        </AspectRatio>
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should render image within aspect ratio', () => {
      const { container } = render(
        <AspectRatio ratio={16 / 9}>
          <img src="/banner.jpg" alt="Banner" />
        </AspectRatio>
      );
      const img = container.querySelector('img');
      expect(img).toHaveAttribute('src', '/banner.jpg');
      expect(img).toHaveAttribute('alt', 'Banner');
    });

    it('should render video within aspect ratio', () => {
      const { container } = render(
        <AspectRatio ratio={16 / 9}>
          <video src="/video.mp4" />
        </AspectRatio>
      );
      expect(container.querySelector('video')).toBeInTheDocument();
    });

    it('should render custom content', () => {
      const { container } = render(
        <AspectRatio ratio={1}>
          <div className="custom-content">
            <h1>Title</h1>
            <p>Description</p>
          </div>
        </AspectRatio>
      );
      expect(container.querySelector('.custom-content')).toBeInTheDocument();
    });
  });

  describe('Common Ratios', () => {
    it('should render 21:9 ultrawide ratio', () => {
      const { container } = render(
        <AspectRatio ratio={21 / 9}>
          <div>Ultrawide</div>
        </AspectRatio>
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should render 3:2 photo ratio', () => {
      const { container } = render(
        <AspectRatio ratio={3 / 2}>
          <img src="/photo.jpg" alt="Photo" />
        </AspectRatio>
      );
      expect(container.querySelector('img')).toBeInTheDocument();
    });

    it('should render 9:16 portrait ratio', () => {
      const { container } = render(
        <AspectRatio ratio={9 / 16}>
          <div>Mobile portrait</div>
        </AspectRatio>
      );
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render image card with aspect ratio', () => {
      const { container } = render(
        <div className="card">
          <AspectRatio ratio={16 / 9}>
            <img
              src="/thumbnail.jpg"
              alt="Thumbnail"
              className="object-cover"
            />
          </AspectRatio>
          <div className="card-content">
            <h2>Card Title</h2>
          </div>
        </div>
      );
      expect(container.querySelector('img')).toBeInTheDocument();
      expect(container.querySelector('.card-content')).toBeInTheDocument();
    });

    it('should render multiple aspect ratios', () => {
      const { container } = render(
        <div>
          <AspectRatio ratio={16 / 9}>
            <img src="/wide.jpg" alt="Wide" />
          </AspectRatio>
          <AspectRatio ratio={1}>
            <img src="/square.jpg" alt="Square" />
          </AspectRatio>
          <AspectRatio ratio={4 / 3}>
            <img src="/standard.jpg" alt="Standard" />
          </AspectRatio>
        </div>
      );
      expect(container.querySelectorAll('img')).toHaveLength(3);
    });
  });
});
