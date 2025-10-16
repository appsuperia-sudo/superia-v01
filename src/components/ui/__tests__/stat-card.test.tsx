import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatCard } from '../stat-card';

describe('StatCard', () => {
  it('should render title and value', () => {
    render(<StatCard title="Total Sales" value="€1,234" icon={<div>Icon</div>} />);
    expect(screen.getByText('Total Sales')).toBeInTheDocument();
    expect(screen.getByText('€1,234')).toBeInTheDocument();
  });

  it('should render icon', () => {
    render(<StatCard title="Test" value="100" icon={<span>📊</span>} />);
    expect(screen.getByText('📊')).toBeInTheDocument();
  });

  it('should render without trend', () => {
    render(<StatCard title="Test" value="100" icon={<div>Icon</div>} />);
    expect(screen.getByText('Test')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('should render positive trend', () => {
    render(
      <StatCard
        title="Sales"
        value="100"
        icon={<div>Icon</div>}
        trend={{ value: '+12%', isPositive: true }}
      />
    );
    const trend = screen.getByText('+12%');
    expect(trend).toBeInTheDocument();
    expect(trend.className).toContain('text-success');
  });

  it('should render negative trend', () => {
    render(
      <StatCard
        title="Sales"
        value="100"
        icon={<div>Icon</div>}
        trend={{ value: '-5%', isPositive: false }}
      />
    );
    const trend = screen.getByText('-5%');
    expect(trend).toBeInTheDocument();
    expect(trend.className).toContain('text-destructive');
  });

  it('should handle numeric value', () => {
    render(<StatCard title="Count" value={42} icon={<div>Icon</div>} />);
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('should merge custom className', () => {
    const { container } = render(
      <StatCard title="Test" value="100" icon={<div>Icon</div>} className="custom-stat" />
    );
    expect(container.innerHTML).toContain('custom-stat');
  });

  it('should apply card gradient animation', () => {
    const { container } = render(<StatCard title="Test" value="100" icon={<div>Icon</div>} />);
    expect(container.innerHTML).toContain('card-gradient');
    expect(container.innerHTML).toContain('animate-fade-in');
  });
});
