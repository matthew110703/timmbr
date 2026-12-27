export type ReviewStatus = 'PENDING' | 'PUBLISHED' | 'REJECTED' | 'HIDDEN';

export type ReviewMediaKind = 'IMAGE' | 'VIDEO';

export type ReviewModerationAction =
  'APPROVE' | 'REJECT' | 'HIDE' | 'RESTORE' | 'APPROVE_REVISION' | 'REJECT_REVISION';

export interface ReviewMedia {
  id: string;
  kind: ReviewMediaKind | string;
  url: string;
  thumbnailUrl?: string | null;
  sortOrder?: number;
}

export interface ReviewProductSummary {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
}

export interface ReviewerSummary {
  id: string;
  name: string;
}

export interface PendingRevision {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  media: ReviewMedia[];
}

export interface AdminReview {
  id: string;
  productId: string;
  orderId: string;
  userId?: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: ReviewStatus;
  helpfulCount: number;
  verifiedPurchase?: boolean;
  votedByViewer?: boolean;
  pendingRevision: PendingRevision | null;
  product?: ReviewProductSummary;
  reviewer?: ReviewerSummary;
  lastModeration?: {
    action: ReviewModerationAction;
    reason: string | null;
    createdAt: string;
  };
  media: ReviewMedia[];
  createdAt: string;
  updatedAt: string;
}

export type ReviewSortPreset = 'newest' | 'oldest' | 'rating_desc' | 'rating_asc';

export interface GetAdminReviewsParams {
  page?: number;
  limit?: number;
  status?: ReviewStatus;
  hasPendingRevision?: boolean;
  hasMedia?: boolean;
  rating?: number;
  search?: string;
  sort?: ReviewSortPreset;
}

export type ReviewStatusCounts = Record<ReviewStatus, number> & {
  total: number;
};

export interface AdminReviewModerationInput {
  reason?: string;
}

export interface ReviewModerationEvent {
  id: string;
  reviewId?: string;
  revisionId?: string | null;
  actorId?: string;
  action: ReviewModerationAction | string;
  reason: string | null;
  createdAt: string;
  actor?: { id: string; name: string } | null;
}

export const REVIEW_STATUSES: ReviewStatus[] = ['PENDING', 'PUBLISHED', 'REJECTED', 'HIDDEN'];
