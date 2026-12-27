import React from 'react';
import { Badge, type BadgeProps } from '@timmbr/ui';
import { strings } from '../strings';
import type { ReviewStatus } from '../types';

const VARIANT: Record<ReviewStatus, BadgeProps['variant']> = {
  PENDING: 'warning',
  PUBLISHED: 'success',
  HIDDEN: 'outline',
  REJECTED: 'destructive',
};

export interface ReviewStatusBadgeProps {
  status: ReviewStatus;
  className?: string;
}

export const ReviewStatusBadge: React.FC<ReviewStatusBadgeProps> = ({ status, className }) => (
  <Badge variant={VARIANT[status] ?? 'outline'} size="sm" dot className={className}>
    {strings.reviewStatus[status] ?? status}
  </Badge>
);
