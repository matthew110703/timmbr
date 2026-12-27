import type { AdminReview, ReviewStatus } from '../types';

export type ReviewModerationKind =
  'approve' | 'reject' | 'hide' | 'restore' | 'approveRevision' | 'rejectRevision';

export interface ReviewModerationCommand {
  kind: ReviewModerationKind;
  requiresReason: boolean;
  destructive: boolean;
  revisionId?: string;
}

/** Mirrors timmbr-core's review state machine; REJECTED has no way out. */
const STATUS_ACTIONS: Record<ReviewStatus, ReviewModerationKind[]> = {
  PENDING: ['approve', 'reject'],
  PUBLISHED: ['hide'],
  HIDDEN: ['restore'],
  REJECTED: [],
};

const REQUIRES_REASON: ReadonlySet<ReviewModerationKind> = new Set([
  'reject',
  'hide',
  'rejectRevision',
]);

function command(kind: ReviewModerationKind, revisionId?: string): ReviewModerationCommand {
  return {
    kind,
    revisionId,
    requiresReason: REQUIRES_REASON.has(kind),
    destructive: REQUIRES_REASON.has(kind),
  };
}

/** Actions on the review itself (shown in the page header). */
export function getStatusCommands(review: AdminReview): ReviewModerationCommand[] {
  return STATUS_ACTIONS[review.status].map((kind) => command(kind));
}

/** Actions on the customer's pending edit (shown next to the edit). */
export function getRevisionCommands(review: AdminReview): ReviewModerationCommand[] {
  const revisionId = review.pendingRevision?.id;
  if (!revisionId) return [];
  return [command('approveRevision', revisionId), command('rejectRevision', revisionId)];
}
