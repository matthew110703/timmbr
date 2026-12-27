import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsTriggerText, TabsContent } from './Tabs';

describe('Tabs', () => {
  it('switches active tab and content panel when clicking second tab', () => {
    const onValueChange = vi.fn();
    render(
      <Tabs defaultValue="details" onValueChange={onValueChange}>
        <TabsList>
          <TabsTrigger value="details">
            <TabsTriggerText>Details</TabsTriggerText>
          </TabsTrigger>
          <TabsTrigger value="activity">
            <TabsTriggerText>Activity</TabsTriggerText>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="details">Order Details Panel</TabsContent>
        <TabsContent value="activity">Order Activity Timeline</TabsContent>
      </Tabs>,
    );

    // Initial state: Details active
    expect(screen.getByText('Order Details Panel')).toBeInTheDocument();
    expect(screen.queryByText('Order Activity Timeline')).not.toBeInTheDocument();

    const activityTrigger = screen.getByRole('tab', { name: 'Activity' });
    expect(activityTrigger).toHaveAttribute('aria-selected', 'false');

    // Click second tab
    fireEvent.click(activityTrigger);

    expect(onValueChange).toHaveBeenCalledWith('activity');
    expect(activityTrigger).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Order Activity Timeline')).toBeInTheDocument();
    expect(screen.queryByText('Order Details Panel')).not.toBeInTheDocument();
  });
});
