import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '../resizable';

describe('Resizable', () => {
  describe('ResizablePanelGroup', () => {
    it('should render panel group', () => {
      const { container } = render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel>Panel 1</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(container.querySelector('[data-panel-group]')).toBeInTheDocument();
    });

    it('should render with horizontal direction', () => {
      const { container } = render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel>Panel</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(container.querySelector('[data-panel-group-direction="horizontal"]')).toBeInTheDocument();
    });

    it('should render with vertical direction', () => {
      const { container } = render(
        <ResizablePanelGroup direction="vertical">
          <ResizablePanel>Panel</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(container.querySelector('[data-panel-group-direction="vertical"]')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ResizablePanelGroup direction="horizontal" className="custom-group">
          <ResizablePanel>Panel</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(container.querySelector('[data-panel-group]')).toHaveClass('custom-group');
    });

    it('should render children', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel>Content here</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Content here')).toBeInTheDocument();
    });
  });

  describe('ResizablePanel', () => {
    it('should render panel', () => {
      const { container } = render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel>Panel content</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Panel content')).toBeInTheDocument();
      expect(container.querySelector('[data-panel]')).toBeInTheDocument();
    });

    it('should render with default size', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={30}>Panel</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Panel')).toBeInTheDocument();
    });

    it('should render with min and max size', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel minSize={10} maxSize={90}>Panel</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Panel')).toBeInTheDocument();
    });

    it('should handle collapsible panel', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel collapsible>Collapsible</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Collapsible')).toBeInTheDocument();
    });
  });

  describe('ResizableHandle', () => {
    it('should render handle between panels', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={50}>Panel 1</ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize={50}>Panel 2</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Panel 1')).toBeInTheDocument();
      expect(screen.getByText('Panel 2')).toBeInTheDocument();
    });

    it('should render with handle grip', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={50}>Panel 1</ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={50}>Panel 2</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Panel 1')).toBeInTheDocument();
      expect(screen.getByText('Panel 2')).toBeInTheDocument();
    });

    it('should render with custom className', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={50}>Panel 1</ResizablePanel>
          <ResizableHandle className="custom-handle" />
          <ResizablePanel defaultSize={50}>Panel 2</ResizablePanel>
        </ResizablePanelGroup>
      );
      expect(screen.getByText('Panel 1')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete resizable layout', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={50}>
            <div>Left Panel</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={50}>
            <div>Right Panel</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      );

      expect(screen.getByText('Left Panel')).toBeInTheDocument();
      expect(screen.getByText('Right Panel')).toBeInTheDocument();
    });

    it('should render vertical layout', () => {
      render(
        <ResizablePanelGroup direction="vertical">
          <ResizablePanel>Top</ResizablePanel>
          <ResizableHandle />
          <ResizablePanel>Bottom</ResizablePanel>
        </ResizablePanelGroup>
      );

      expect(screen.getByText('Top')).toBeInTheDocument();
      expect(screen.getByText('Bottom')).toBeInTheDocument();
    });

    it('should render nested panels', () => {
      render(
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel>
            <ResizablePanelGroup direction="vertical">
              <ResizablePanel>Nested Top</ResizablePanel>
              <ResizableHandle />
              <ResizablePanel>Nested Bottom</ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel>Right</ResizablePanel>
        </ResizablePanelGroup>
      );

      expect(screen.getByText('Nested Top')).toBeInTheDocument();
      expect(screen.getByText('Nested Bottom')).toBeInTheDocument();
      expect(screen.getByText('Right')).toBeInTheDocument();
    });
  });
});
