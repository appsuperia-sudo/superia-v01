import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '../collapsible';

describe('Collapsible', () => {
  describe('Collapsible Root', () => {
    it('should render collapsible container', () => {
      const { container } = render(
        <Collapsible>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        </Collapsible>
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should be closed by default', () => {
      const { container } = render(
        <Collapsible>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );
      expect(container.querySelector('[data-state="closed"]')).toBeInTheDocument();
    });

    it('should be open when defaultOpen is true', () => {
      const { container } = render(
        <Collapsible defaultOpen>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );
      expect(container.querySelector('[data-state="open"]')).toBeInTheDocument();
    });
  });

  describe('CollapsibleTrigger', () => {
    it('should render trigger button', () => {
      render(
        <Collapsible>
          <CollapsibleTrigger>Open</CollapsibleTrigger>
        </Collapsible>
      );
      expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    });

    it('should toggle collapsible on click', async () => {
      const user = userEvent.setup();
      const { container } = render(
        <Collapsible>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );

      const button = screen.getByRole('button');
      expect(container.querySelector('[data-state="closed"]')).toBeInTheDocument();

      await user.click(button);
      expect(container.querySelector('[data-state="open"]')).toBeInTheDocument();

      await user.click(button);
      expect(container.querySelector('[data-state="closed"]')).toBeInTheDocument();
    });

    it('should have data-state attribute', () => {
      render(
        <Collapsible>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        </Collapsible>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('data-state');
    });
  });

  describe('CollapsibleContent', () => {
    it('should render content when open', async () => {
      const user = userEvent.setup();
      render(
        <Collapsible>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Hidden content</CollapsibleContent>
        </Collapsible>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Hidden content')).toBeInTheDocument();
    });

    it('should have data-state attribute', () => {
      const { container } = render(
        <Collapsible defaultOpen>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );
      const content = screen.getByText('Content').parentElement;
      expect(content).toHaveAttribute('data-state', 'open');
    });

    it('should be hidden when closed', () => {
      const { container } = render(
        <Collapsible>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );
      const content = container.querySelector('[data-state="closed"]');
      expect(content).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete collapsible', async () => {
      const user = userEvent.setup();
      render(
        <Collapsible>
          <CollapsibleTrigger>Show more</CollapsibleTrigger>
          <CollapsibleContent>
            <div>Additional information here</div>
          </CollapsibleContent>
        </Collapsible>
      );

      expect(screen.getByRole('button', { name: 'Show more' })).toBeInTheDocument();

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Additional information here')).toBeInTheDocument();
    });

    it('should handle controlled state', async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <Collapsible open={false}>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('data-state', 'closed');

      rerender(
        <Collapsible open={true}>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent>Content</CollapsibleContent>
        </Collapsible>
      );

      expect(button).toHaveAttribute('data-state', 'open');
    });

    it('should render with custom trigger and content', async () => {
      const user = userEvent.setup();
      render(
        <Collapsible>
          <CollapsibleTrigger asChild>
            <button className="custom-button">Custom Toggle</button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p>Custom content paragraph</p>
          </CollapsibleContent>
        </Collapsible>
      );

      expect(screen.getByRole('button', { name: 'Custom Toggle' })).toBeInTheDocument();

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Custom content paragraph')).toBeInTheDocument();
    });
  });
});
