import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
  MenubarSeparator,
  MenubarLabel,
  MenubarCheckboxItem,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarShortcut,
} from '../menubar';

describe('Menubar', () => {
  describe('Menubar Root', () => {
    it('should render menubar', () => {
      const { container } = render(<Menubar />);
      expect(container.querySelector('[role="menubar"]')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(<Menubar className="custom-menubar" />);
      const menubar = container.querySelector('[role="menubar"]');
      expect(menubar).toHaveClass('custom-menubar');
    });

    it('should render children', () => {
      render(
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
          </MenubarMenu>
        </Menubar>
      );
      expect(screen.getByText('File')).toBeInTheDocument();
    });
  });

  describe('MenubarMenu and MenubarTrigger', () => {
    it('should render menu trigger', () => {
      render(
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
          </MenubarMenu>
        </Menubar>
      );
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });

    it('should apply custom className to trigger', () => {
      render(
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger className="custom-trigger">View</MenubarTrigger>
          </MenubarMenu>
        </Menubar>
      );
      expect(screen.getByText('View')).toHaveClass('custom-trigger');
    });

    it('should render multiple menu triggers', () => {
      render(
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>View</MenubarTrigger>
          </MenubarMenu>
        </Menubar>
      );
      expect(screen.getByText('File')).toBeInTheDocument();
      expect(screen.getByText('Edit')).toBeInTheDocument();
      expect(screen.getByText('View')).toBeInTheDocument();
    });
  });

  describe('MenubarItem', () => {
    it('should be defined', () => {
      expect(MenubarItem).toBeDefined();
    });
  });

  describe('MenubarSeparator', () => {
    it('should be defined', () => {
      expect(MenubarSeparator).toBeDefined();
    });
  });

  describe('MenubarLabel', () => {
    it('should be defined', () => {
      expect(MenubarLabel).toBeDefined();
    });
  });

  describe('MenubarCheckboxItem', () => {
    it('should be defined', () => {
      expect(MenubarCheckboxItem).toBeDefined();
    });
  });

  describe('MenubarRadioGroup', () => {
    it('should be defined', () => {
      expect(MenubarRadioGroup).toBeDefined();
    });
  });

  describe('MenubarRadioItem', () => {
    it('should be defined', () => {
      expect(MenubarRadioItem).toBeDefined();
    });
  });

  describe('MenubarShortcut', () => {
    it('should be defined', () => {
      expect(MenubarShortcut).toBeDefined();
    });
  });

  describe('MenubarContent', () => {
    it('should be defined', () => {
      expect(MenubarContent).toBeDefined();
    });
  });

  describe('Integration', () => {
    it('should render complete menubar', () => {
      render(
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>New</MenubarItem>
              <MenubarItem>Open</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Cut</MenubarItem>
              <MenubarItem>Copy</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      );

      expect(screen.getByText('File')).toBeInTheDocument();
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });

    it('should handle disabled menu items', () => {
      render(
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem disabled>Save</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      );

      expect(screen.getByText('File')).toBeInTheDocument();
    });
  });
});
