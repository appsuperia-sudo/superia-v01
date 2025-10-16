import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Popover, PopoverTrigger, PopoverContent } from '../popover';

describe('Popover', () => {
  describe('Popover Root', () => {
    it('should render popover trigger', () => {
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
        </Popover>
      );
      expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    });

    it('should not show content by default', () => {
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Content</PopoverContent>
        </Popover>
      );
      expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });
  });

  describe('PopoverTrigger', () => {
    it('should render trigger button', () => {
      render(
        <Popover>
          <PopoverTrigger>Click me</PopoverTrigger>
        </Popover>
      );
      expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    });

    it('should open popover on click', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Open Popover</PopoverTrigger>
          <PopoverContent>Popover content</PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Popover content')).toBeInTheDocument();
    });

    it('should support custom trigger element', () => {
      render(
        <Popover>
          <PopoverTrigger asChild>
            <button className="custom-trigger">Custom</button>
          </PopoverTrigger>
        </Popover>
      );
      expect(screen.getByRole('button', { name: 'Custom' })).toBeInTheDocument();
    });
  });

  describe('PopoverContent', () => {
    it('should render content when open', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Test content</PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Test content')).toBeInTheDocument();
    });

    it('should render with custom className', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent className="custom-content">Content</PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should support align prop', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent align="start">Aligned content</PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Aligned content')).toBeInTheDocument();
    });

    it('should support sideOffset prop', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent sideOffset={10}>Content</PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button'));
      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete popover', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Settings</PopoverTrigger>
          <PopoverContent>
            <div>
              <h3>Popover Settings</h3>
              <p>Configure your preferences</p>
            </div>
          </PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button', { name: 'Settings' }));
      expect(screen.getByText('Popover Settings')).toBeInTheDocument();
      expect(screen.getByText('Configure your preferences')).toBeInTheDocument();
    });

    it('should handle controlled popover', async () => {
      const { rerender } = render(
        <Popover open={false}>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Content</PopoverContent>
        </Popover>
      );

      expect(screen.queryByText('Content')).not.toBeInTheDocument();

      rerender(
        <Popover open={true}>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Content</PopoverContent>
        </Popover>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should render popover with form', async () => {
      const user = userEvent.setup();
      render(
        <Popover>
          <PopoverTrigger>Edit</PopoverTrigger>
          <PopoverContent>
            <form>
              <label htmlFor="name">Name</label>
              <input id="name" type="text" />
              <button type="submit">Save</button>
            </form>
          </PopoverContent>
        </Popover>
      );

      await user.click(screen.getByRole('button', { name: 'Edit' }));
      expect(screen.getByLabelText('Name')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('should close popover on outside click', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <button data-testid="outside">Outside</button>
          <Popover>
            <PopoverTrigger>Open</PopoverTrigger>
            <PopoverContent>Popover content</PopoverContent>
          </Popover>
        </div>
      );

      await user.click(screen.getByRole('button', { name: 'Open' }));
      expect(screen.getByText('Popover content')).toBeInTheDocument();

      await user.click(screen.getByTestId('outside'));
      expect(screen.queryByText('Popover content')).not.toBeInTheDocument();
    });
  });
});
