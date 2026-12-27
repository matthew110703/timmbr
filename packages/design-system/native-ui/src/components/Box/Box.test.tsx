import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Box } from './Box';

describe('Box', () => {
  it('renders children cleanly', () => {
    render(<Box>Box Content</Box>);
    expect(screen.getByText('Box Content')).toBeInTheDocument();
  });

  it('applies custom class names', () => {
    render(
      <Box className="p-4 bg-primary" data-testid="box">
        Content
      </Box>,
    );
    const el = screen.getByTestId('box');
    expect(el).toHaveClass('box-border', 'p-4', 'bg-primary');
  });

  it('triggers onPress handler on click', () => {
    const onPress = vi.fn();
    render(<Box onPress={onPress}>Clickable</Box>);
    fireEvent.click(screen.getByText('Clickable'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
