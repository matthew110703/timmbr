import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import {
  Sparkles,
  InstagramIcon,
  FacebookIcon,
  LinkedInIcon,
  TwitterXIcon,
  XIcon,
  TwitterIcon,
} from '@timmbr/icons';
import { Icon } from './Icon';

describe('Icon Component', () => {
  it('renders icon with Lucide component', () => {
    render(<Icon icon={Sparkles} aria-label="sparkles-icon" />);
    expect(screen.getByLabelText('sparkles-icon')).toBeInTheDocument();
    expect(screen.getByTestId('timmbr-icon')).toHaveAttribute('data-slot', 'icon');
  });

  it('renders clickable button icon and handles click', async () => {
    const handleClick = vi.fn();
    render(<Icon icon={Sparkles} clickable aria-label="Action" onClick={handleClick} />);
    const btn = screen.getByRole('button', { name: /action/i });
    expect(btn).toBeInTheDocument();
    await userEvent.click(btn);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders raw SVG content', () => {
    render(
      <Icon
        svg={
          <svg data-testid="raw-svg">
            <circle cx="5" cy="5" r="5" />
          </svg>
        }
      />,
    );
    expect(screen.getByTestId('raw-svg')).toBeInTheDocument();
  });

  it('accepts custom style and className', () => {
    render(<Icon icon={Sparkles} className="custom-icon" style={{ color: 'rgb(255, 0, 0)' }} />);
    const el = screen.getByTestId('timmbr-icon');
    expect(el).toHaveClass('custom-icon');
    expect(el).toHaveStyle({ color: 'rgb(255, 0, 0)' });
  });

  describe('Social icons from Figma node 246-853', () => {
    it('renders InstagramIcon with default 32px dimensions and currentColor', () => {
      const { container } = render(<InstagramIcon data-testid="instagram" />);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('width', '32');
      expect(svg).toHaveAttribute('height', '32');
      expect(svg).toHaveAttribute('viewBox', '0 0 35 35');
      const paths = svg?.querySelectorAll('path');
      expect(paths && paths.length).toBeGreaterThan(0);
      paths?.forEach((p) => expect(p).toHaveAttribute('fill', 'currentColor'));
    });

    it('renders FacebookIcon with default 32px dimensions and currentColor', () => {
      const { container } = render(<FacebookIcon data-testid="facebook" />);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('width', '32');
      expect(svg).toHaveAttribute('height', '32');
      expect(svg).toHaveAttribute('viewBox', '0 0 33 33');
      const path = svg?.querySelector('path');
      expect(path).toHaveAttribute('fill', 'currentColor');
    });

    it('renders LinkedInIcon with default 32px dimensions and currentColor', () => {
      const { container } = render(<LinkedInIcon data-testid="linkedin" />);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('width', '32');
      expect(svg).toHaveAttribute('height', '32');
      expect(svg).toHaveAttribute('viewBox', '0 0 30 30');
      const path = svg?.querySelector('path');
      expect(path).toHaveAttribute('fill', 'currentColor');
    });

    it('renders TwitterXIcon and aliases with default 32px dimensions and currentColor', () => {
      const { container } = render(
        <>
          <TwitterXIcon data-testid="twitter-x" />
          <XIcon data-testid="x" />
          <TwitterIcon data-testid="twitter" />
        </>,
      );
      const svgs = container.querySelectorAll('svg');
      expect(svgs).toHaveLength(3);
      svgs.forEach((svg) => {
        expect(svg).toHaveAttribute('width', '32');
        expect(svg).toHaveAttribute('height', '32');
        expect(svg).toHaveAttribute('viewBox', '0 0 27 27');
        expect(svg.querySelector('path')).toHaveAttribute('fill', 'currentColor');
      });
    });

    it('renders custom social icons inside the unified <Icon /> wrapper', () => {
      render(<Icon icon={InstagramIcon} size="xl" aria-label="Social Instagram" />);
      expect(screen.getByLabelText('Social Instagram')).toBeInTheDocument();
    });
  });
});
