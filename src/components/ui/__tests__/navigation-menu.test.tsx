import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
  navigationMenuTriggerStyle,
} from '../navigation-menu';

describe('NavigationMenu', () => {
  describe('NavigationMenu Root', () => {
    it('should render navigation menu', () => {
      const { container } = render(<NavigationMenu />);
      expect(container.querySelector('nav')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(<NavigationMenu className="custom-nav" />);
      const nav = container.querySelector('nav');
      expect(nav).toHaveClass('custom-nav');
    });

    it('should render children', () => {
      render(
        <NavigationMenu>
          <NavigationMenuList>
            <div>Child content</div>
          </NavigationMenuList>
        </NavigationMenu>
      );
      expect(screen.getByText('Child content')).toBeInTheDocument();
    });
  });

  describe('NavigationMenuList', () => {
    it('should render list', () => {
      const { container } = render(
        <NavigationMenu>
          <NavigationMenuList />
        </NavigationMenu>
      );
      expect(container.querySelector('ul')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <NavigationMenu>
          <NavigationMenuList className="custom-list" />
        </NavigationMenu>
      );
      const list = container.querySelector('ul');
      expect(list).toHaveClass('custom-list');
    });
  });

  describe('NavigationMenuItem', () => {
    it('should be defined', () => {
      expect(NavigationMenuItem).toBeDefined();
    });

    it('should render item', () => {
      const { container } = render(
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>Item</NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );
      expect(container.querySelector('li')).toBeInTheDocument();
    });
  });

  describe('NavigationMenuTrigger', () => {
    it('should render trigger', () => {
      render(
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Features</NavigationMenuTrigger>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );
      expect(screen.getByText('Features')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger className="custom-trigger">
                Products
              </NavigationMenuTrigger>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );
      expect(screen.getByText('Products')).toHaveClass('custom-trigger');
    });
  });

  describe('NavigationMenuContent', () => {
    it('should be defined', () => {
      expect(NavigationMenuContent).toBeDefined();
    });
  });

  describe('NavigationMenuLink', () => {
    it('should be defined', () => {
      expect(NavigationMenuLink).toBeDefined();
    });

    it('should render link', () => {
      render(
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuLink href="/about">About</NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );
      expect(screen.getByText('About')).toBeInTheDocument();
    });
  });

  describe('navigationMenuTriggerStyle', () => {
    it('should return a className', () => {
      const className = navigationMenuTriggerStyle();
      expect(typeof className).toBe('string');
      expect(className.length).toBeGreaterThan(0);
    });
  });

  describe('Integration', () => {
    it('should render complete navigation menu', () => {
      render(
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Features</NavigationMenuTrigger>
              <NavigationMenuContent>
                <div>Feature 1</div>
                <div>Feature 2</div>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink href="/about">About</NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );

      expect(screen.getByText('Features')).toBeInTheDocument();
      expect(screen.getByText('About')).toBeInTheDocument();
    });

    it('should handle multiple menu items', () => {
      render(
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuLink href="/home">Home</NavigationMenuLink>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink href="/services">Services</NavigationMenuLink>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink href="/contact">Contact</NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );

      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('Services')).toBeInTheDocument();
      expect(screen.getByText('Contact')).toBeInTheDocument();
    });
  });
});
