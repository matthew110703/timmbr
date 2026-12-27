import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Pressable } from './Pressable';

describe('Pressable', () => {
  it('triggers onPress on click', () => {
    const onPress = vi.fn();
    render(<Pressable onPress={onPress}>Tap me</Pressable>);
    fireEvent.click(screen.getByText('Tap me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('prevents interaction when isDisabled is true', () => {
    const onPress = vi.fn();
    render(
      <Pressable isDisabled onPress={onPress}>
        Disabled
      </Pressable>,
    );
    const el = screen.getByRole('button');
    expect(el).toBeDisabled();
    fireEvent.click(el);
    expect(onPress).not.toHaveBeenCalled();
  });
});
