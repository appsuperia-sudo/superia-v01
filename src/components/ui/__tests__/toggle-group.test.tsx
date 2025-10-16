import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ToggleGroup, ToggleGroupItem } from '../toggle-group';

describe('ToggleGroup', () => {
  describe('ToggleGroup Root', () => {
    it('should render toggle group', () => {
      const { container } = render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(container.querySelector('[role="group"]')).toBeInTheDocument();
    });

    it('should render with single type', () => {
      render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="a">Option A</ToggleGroupItem>
          <ToggleGroupItem value="b">Option B</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('Option A')).toBeInTheDocument();
      expect(screen.getByText('Option B')).toBeInTheDocument();
    });

    it('should render with multiple type', () => {
      render(
        <ToggleGroup type="multiple">
          <ToggleGroupItem value="a">Option A</ToggleGroupItem>
          <ToggleGroupItem value="b">Option B</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('Option A')).toBeInTheDocument();
      expect(screen.getByText('Option B')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ToggleGroup type="single" className="custom-group">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(container.querySelector('[role="group"]')).toHaveClass('custom-group');
    });

    it('should handle default value', () => {
      render(
        <ToggleGroup type="single" defaultValue="a">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B</ToggleGroupItem>
        </ToggleGroup>
      );
      const buttonA = screen.getByText('A');
      expect(buttonA).toHaveAttribute('data-state', 'on');
    });

    it('should handle controlled value', () => {
      render(
        <ToggleGroup type="single" value="b">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B</ToggleGroupItem>
        </ToggleGroup>
      );
      const buttonB = screen.getByText('B');
      expect(buttonB).toHaveAttribute('data-state', 'on');
    });
  });

  describe('ToggleGroupItem', () => {
    it('should render toggle item', () => {
      render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="item">Toggle Item</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('Toggle Item')).toBeInTheDocument();
    });

    it('should have button type', () => {
      const { container } = render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="item">Toggle</ToggleGroupItem>
        </ToggleGroup>
      );
      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Toggle');
    });

    it('should apply custom className', () => {
      render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="item" className="custom-item">Item</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('Item')).toHaveClass('custom-item');
    });

    it('should be disabled when disabled prop is true', () => {
      render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="item" disabled>Disabled</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('Disabled')).toBeDisabled();
    });

    it('should have data-state attribute', () => {
      render(
        <ToggleGroup type="single">
          <ToggleGroupItem value="item">Item</ToggleGroupItem>
        </ToggleGroup>
      );
      const button = screen.getByText('Item');
      expect(button).toHaveAttribute('data-state');
    });
  });

  describe('Integration', () => {
    it('should render complete toggle group with multiple items', () => {
      render(
        <ToggleGroup type="single" defaultValue="left">
          <ToggleGroupItem value="left">Left</ToggleGroupItem>
          <ToggleGroupItem value="center">Center</ToggleGroupItem>
          <ToggleGroupItem value="right">Right</ToggleGroupItem>
        </ToggleGroup>
      );

      expect(screen.getByText('Left')).toBeInTheDocument();
      expect(screen.getByText('Center')).toBeInTheDocument();
      expect(screen.getByText('Right')).toBeInTheDocument();
      expect(screen.getByText('Left')).toHaveAttribute('data-state', 'on');
    });

    it('should handle variant prop', () => {
      render(
        <ToggleGroup type="single" variant="outline">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('A')).toBeInTheDocument();
      expect(screen.getByText('B')).toBeInTheDocument();
    });

    it('should handle size prop', () => {
      render(
        <ToggleGroup type="single" size="sm">
          <ToggleGroupItem value="a">Small A</ToggleGroupItem>
          <ToggleGroupItem value="b">Small B</ToggleGroupItem>
        </ToggleGroup>
      );
      expect(screen.getByText('Small A')).toBeInTheDocument();
      expect(screen.getByText('Small B')).toBeInTheDocument();
    });
  });
});
