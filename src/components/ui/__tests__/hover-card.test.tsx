import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HoverCard, HoverCardTrigger, HoverCardContent } from '../hover-card';

describe('HoverCard', () => {
  it('should render trigger', () => {
    render(
      <HoverCard>
        <HoverCardTrigger>Hover me</HoverCardTrigger>
      </HoverCard>
    );
    expect(screen.getByText('Hover me')).toBeInTheDocument();
  });

  it('should not show content initially', () => {
    render(
      <HoverCard>
        <HoverCardTrigger>Trigger</HoverCardTrigger>
        <HoverCardContent>Content</HoverCardContent>
      </HoverCard>
    );
    expect(screen.queryByText('Content')).not.toBeInTheDocument();
  });

  it('should show content when open', () => {
    render(
      <HoverCard open>
        <HoverCardTrigger>Hover</HoverCardTrigger>
        <HoverCardContent>Card content</HoverCardContent>
      </HoverCard>
    );

    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('should render content with className', () => {
    render(
      <HoverCard open>
        <HoverCardTrigger>Trigger</HoverCardTrigger>
        <HoverCardContent className="custom-content">Content</HoverCardContent>
      </HoverCard>
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('should support align prop', () => {
    render(
      <HoverCard open>
        <HoverCardTrigger>Trigger</HoverCardTrigger>
        <HoverCardContent align="start">Aligned content</HoverCardContent>
      </HoverCard>
    );

    expect(screen.getByText('Aligned content')).toBeInTheDocument();
  });

  it('should support sideOffset prop', () => {
    render(
      <HoverCard open>
        <HoverCardTrigger>Trigger</HoverCardTrigger>
        <HoverCardContent sideOffset={10}>Content</HoverCardContent>
      </HoverCard>
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('should render with asChild trigger', () => {
    render(
      <HoverCard>
        <HoverCardTrigger asChild>
          <button>Custom trigger</button>
        </HoverCardTrigger>
      </HoverCard>
    );
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should handle controlled state', () => {
    const { rerender } = render(
      <HoverCard open={false}>
        <HoverCardTrigger>Trigger</HoverCardTrigger>
        <HoverCardContent>Content</HoverCardContent>
      </HoverCard>
    );

    expect(screen.queryByText('Content')).not.toBeInTheDocument();

    rerender(
      <HoverCard open={true}>
        <HoverCardTrigger>Trigger</HoverCardTrigger>
        <HoverCardContent>Content</HoverCardContent>
      </HoverCard>
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
  });
});
