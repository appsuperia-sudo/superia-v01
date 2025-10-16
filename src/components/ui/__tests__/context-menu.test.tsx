import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioItem,
  ContextMenuRadioGroup,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
} from '../context-menu';

describe('ContextMenu', () => {
  describe('ContextMenu and ContextMenuTrigger', () => {
    it('should render trigger', () => {
      render(
        <ContextMenu>
          <ContextMenuTrigger>Right click me</ContextMenuTrigger>
        </ContextMenu>
      );
      expect(screen.getByText('Right click me')).toBeInTheDocument();
    });

    it('should render trigger as child', () => {
      render(
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div>Custom trigger</div>
          </ContextMenuTrigger>
        </ContextMenu>
      );
      expect(screen.getByText('Custom trigger')).toBeInTheDocument();
    });
  });

  describe('ContextMenuContent', () => {
    it('should be defined', () => {
      // ContextMenuContent renders via portal and requires user interaction
      // Just verify the component exists
      expect(ContextMenuContent).toBeDefined();
    });
  });

  describe('ContextMenuItem', () => {
    it('should be defined', () => {
      expect(ContextMenuItem).toBeDefined();
    });
  });

  describe('ContextMenuCheckboxItem', () => {
    it('should be defined', () => {
      expect(ContextMenuCheckboxItem).toBeDefined();
    });
  });

  describe('ContextMenuRadioGroup and ContextMenuRadioItem', () => {
    it('should be defined', () => {
      expect(ContextMenuRadioGroup).toBeDefined();
      expect(ContextMenuRadioItem).toBeDefined();
    });
  });

  describe('ContextMenuLabel', () => {
    it('should be defined', () => {
      expect(ContextMenuLabel).toBeDefined();
    });
  });

  describe('ContextMenuSeparator', () => {
    it('should be defined', () => {
      expect(ContextMenuSeparator).toBeDefined();
    });
  });

  describe('ContextMenuShortcut', () => {
    it('should be defined', () => {
      expect(ContextMenuShortcut).toBeDefined();
    });
  });

  describe('ContextMenuSub', () => {
    it('should be defined', () => {
      expect(ContextMenuSub).toBeDefined();
      expect(ContextMenuSubTrigger).toBeDefined();
      expect(ContextMenuSubContent).toBeDefined();
    });
  });

  describe('Integration', () => {
    it('should render trigger element', () => {
      render(
        <ContextMenu>
          <ContextMenuTrigger>Right click area</ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem>Item</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      );

      expect(screen.getByText('Right click area')).toBeInTheDocument();
    });
  });
});
