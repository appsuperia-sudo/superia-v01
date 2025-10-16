import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
} from '../drawer';

describe('Drawer', () => {
  describe('Drawer Root and Trigger', () => {
    it('should render trigger', () => {
      render(
        <Drawer>
          <DrawerTrigger>Open Drawer</DrawerTrigger>
        </Drawer>
      );
      expect(screen.getByText('Open Drawer')).toBeInTheDocument();
    });

    it('should render trigger as child', () => {
      render(
        <Drawer>
          <DrawerTrigger asChild>
            <button>Custom Trigger</button>
          </DrawerTrigger>
        </Drawer>
      );
      expect(screen.getByRole('button', { name: 'Custom Trigger' })).toBeInTheDocument();
    });
  });

  describe('DrawerContent', () => {
    it('should show content when open', () => {
      render(
        <Drawer open>
          <DrawerContent>Drawer content</DrawerContent>
        </Drawer>
      );
      expect(screen.getByText('Drawer content')).toBeInTheDocument();
    });

    it('should not show content when closed', () => {
      render(
        <Drawer open={false}>
          <DrawerContent>Drawer content</DrawerContent>
        </Drawer>
      );
      expect(screen.queryByText('Drawer content')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Drawer open>
          <DrawerContent className="custom-drawer">Content</DrawerContent>
        </Drawer>
      );
      const customElement = document.body.querySelector('.custom-drawer');
      expect(customElement).toBeInTheDocument();
    });
  });

  describe('DrawerHeader', () => {
    it('should render header', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerHeader>Header content</DrawerHeader>
          </DrawerContent>
        </Drawer>
      );
      expect(screen.getByText('Header content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerHeader className="custom-header">Header</DrawerHeader>
          </DrawerContent>
        </Drawer>
      );
      const header = screen.getByText('Header');
      expect(header).toHaveClass('custom-header');
    });
  });

  describe('DrawerFooter', () => {
    it('should render footer', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerFooter>Footer content</DrawerFooter>
          </DrawerContent>
        </Drawer>
      );
      expect(screen.getByText('Footer content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerFooter className="custom-footer">Footer</DrawerFooter>
          </DrawerContent>
        </Drawer>
      );
      const footer = screen.getByText('Footer');
      expect(footer).toHaveClass('custom-footer');
    });
  });

  describe('DrawerTitle', () => {
    it('should render title', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerTitle>Drawer Title</DrawerTitle>
          </DrawerContent>
        </Drawer>
      );
      expect(screen.getByText('Drawer Title')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerTitle className="custom-title">Title</DrawerTitle>
          </DrawerContent>
        </Drawer>
      );
      const title = screen.getByText('Title');
      expect(title).toHaveClass('custom-title');
    });
  });

  describe('DrawerDescription', () => {
    it('should render description', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerDescription>Drawer description text</DrawerDescription>
          </DrawerContent>
        </Drawer>
      );
      expect(screen.getByText('Drawer description text')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerDescription className="custom-desc">Description</DrawerDescription>
          </DrawerContent>
        </Drawer>
      );
      const desc = screen.getByText('Description');
      expect(desc).toHaveClass('custom-desc');
    });
  });

  describe('DrawerClose', () => {
    it('should render close button', () => {
      render(
        <Drawer open>
          <DrawerContent>
            <DrawerClose>Close</DrawerClose>
          </DrawerContent>
        </Drawer>
      );
      expect(screen.getByText('Close')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete drawer with all components', () => {
      render(
        <Drawer open>
          <DrawerTrigger>Open</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Edit Profile</DrawerTitle>
              <DrawerDescription>Make changes to your profile</DrawerDescription>
            </DrawerHeader>
            <div>Form content</div>
            <DrawerFooter>
              <button>Save</button>
              <DrawerClose>Cancel</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      );

      expect(screen.getByText('Edit Profile')).toBeInTheDocument();
      expect(screen.getByText('Make changes to your profile')).toBeInTheDocument();
      expect(screen.getByText('Form content')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });

    it('should handle controlled state', () => {
      const { rerender } = render(
        <Drawer open={false}>
          <DrawerContent>Content</DrawerContent>
        </Drawer>
      );

      expect(screen.queryByText('Content')).not.toBeInTheDocument();

      rerender(
        <Drawer open={true}>
          <DrawerContent>Content</DrawerContent>
        </Drawer>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });
});
