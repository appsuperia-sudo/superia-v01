import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../accordion';

describe('Accordion', () => {
  describe('Accordion Root', () => {
    it('should render accordion', () => {
      const { container } = render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Item 1</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should render with single type', () => {
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Item 1</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(screen.getByText('Item 1')).toBeInTheDocument();
    });

    it('should render with multiple type', () => {
      render(
        <Accordion type="multiple">
          <AccordionItem value="item1">
            <AccordionTrigger>Item 1</AccordionTrigger>
          </AccordionItem>
          <AccordionItem value="item2">
            <AccordionTrigger>Item 2</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });
  });

  describe('AccordionItem', () => {
    it('should render accordion item', () => {
      const { container } = render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Trigger</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(container.querySelector('[data-state]')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1" className="custom-item">
            <AccordionTrigger>Trigger</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      const item = container.querySelector('.custom-item');
      expect(item).toBeInTheDocument();
    });

    it('should have border-b styling', () => {
      const { container } = render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Trigger</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      const item = container.querySelector('[data-state]');
      expect(item).toHaveClass('border-b');
    });
  });

  describe('AccordionTrigger', () => {
    it('should render trigger button', () => {
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Click me</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(screen.getByRole('button', { name: /Click me/i })).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger className="custom-trigger">Trigger</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(screen.getByRole('button')).toHaveClass('custom-trigger');
    });

    it('should toggle accordion on click', async () => {
      const user = userEvent.setup();
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Toggle</AccordionTrigger>
            <AccordionContent>Content</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('data-state', 'closed');

      await user.click(button);
      expect(button).toHaveAttribute('data-state', 'open');

      await user.click(button);
      expect(button).toHaveAttribute('data-state', 'closed');
    });

    it('should render chevron icon', () => {
      const { container } = render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Trigger</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      );
      expect(container.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('AccordionContent', () => {
    it('should render content', async () => {
      const user = userEvent.setup();
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Open</AccordionTrigger>
            <AccordionContent>Content text</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Content text')).toBeInTheDocument();
    });

    it('should apply custom className to inner div', async () => {
      const user = userEvent.setup();
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Open</AccordionTrigger>
            <AccordionContent className="custom-content">Content</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      await user.click(screen.getByRole('button'));
      const content = screen.getByText('Content');
      expect(content).toHaveClass('custom-content');
    });

    it('should be collapsed when closed', () => {
      const { container } = render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Trigger</AccordionTrigger>
            <AccordionContent>Hidden content</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      // Content exists but accordion is in closed state
      const trigger = screen.getByRole('button');
      expect(trigger).toHaveAttribute('data-state', 'closed');
    });
  });

  describe('Integration', () => {
    it('should render complete accordion with multiple items', () => {
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Is it accessible?</AccordionTrigger>
            <AccordionContent>Yes. It adheres to the WAI-ARIA design pattern.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item2">
            <AccordionTrigger>Is it styled?</AccordionTrigger>
            <AccordionContent>Yes. It comes with default styles.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item3">
            <AccordionTrigger>Is it animated?</AccordionTrigger>
            <AccordionContent>Yes. It has smooth animations.</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      expect(screen.getByRole('button', { name: /Is it accessible?/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Is it styled?/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Is it animated?/i })).toBeInTheDocument();
    });

    it('should allow only one item open at a time (single type)', async () => {
      const user = userEvent.setup();
      render(
        <Accordion type="single" collapsible>
          <AccordionItem value="item1">
            <AccordionTrigger>Item 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item2">
            <AccordionTrigger>Item 2</AccordionTrigger>
            <AccordionContent>Content 2</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      const button1 = screen.getByRole('button', { name: 'Item 1' });
      const button2 = screen.getByRole('button', { name: 'Item 2' });

      await user.click(button1);
      expect(button1).toHaveAttribute('data-state', 'open');
      expect(button2).toHaveAttribute('data-state', 'closed');

      await user.click(button2);
      expect(button1).toHaveAttribute('data-state', 'closed');
      expect(button2).toHaveAttribute('data-state', 'open');
    });

    it('should allow multiple items open (multiple type)', async () => {
      const user = userEvent.setup();
      render(
        <Accordion type="multiple">
          <AccordionItem value="item1">
            <AccordionTrigger>Item 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item2">
            <AccordionTrigger>Item 2</AccordionTrigger>
            <AccordionContent>Content 2</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      const button1 = screen.getByRole('button', { name: 'Item 1' });
      const button2 = screen.getByRole('button', { name: 'Item 2' });

      await user.click(button1);
      await user.click(button2);

      expect(button1).toHaveAttribute('data-state', 'open');
      expect(button2).toHaveAttribute('data-state', 'open');
    });

    it('should render with default open item', () => {
      render(
        <Accordion type="single" defaultValue="item2">
          <AccordionItem value="item1">
            <AccordionTrigger>Item 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item2">
            <AccordionTrigger>Item 2</AccordionTrigger>
            <AccordionContent>Content 2</AccordionContent>
          </AccordionItem>
        </Accordion>
      );

      expect(screen.getByRole('button', { name: 'Item 1' })).toHaveAttribute('data-state', 'closed');
      expect(screen.getByRole('button', { name: 'Item 2' })).toHaveAttribute('data-state', 'open');
    });
  });
});
