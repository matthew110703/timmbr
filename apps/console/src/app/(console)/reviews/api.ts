import { api, API_ROUTES, reviewAdminRoutes } from '@/lib/api';
import type { PaginatedResult } from '@/types/api';
import type {
  AdminReview,
  AdminReviewModerationInput,
  GetAdminReviewsParams,
  ReviewModerationEvent,
  ReviewSortPreset,
  ReviewStatusCounts,
} from './types';

const SORT: Record<ReviewSortPreset, { sortBy: 'createdAt' | 'rating'; order: 'asc' | 'desc' }> = {
  newest: { sortBy: 'createdAt', order: 'desc' },
  oldest: { sortBy: 'createdAt', order: 'asc' },
  rating_desc: { sortBy: 'rating', order: 'desc' },
  rating_asc: { sortBy: 'rating', order: 'asc' },
};

/** Query params shared by the list and the status counts (counts ignore status). */
function filterParams(params?: GetAdminReviewsParams) {
  return {
    search: params?.search || undefined,
    rating: params?.rating,
    hasPendingRevision: params?.hasPendingRevision ? true : undefined,
    hasMedia: params?.hasMedia ? true : undefined,
  };
}

/**
 * Moderation data changes from other tabs and other moderators, so reads are
 * never cached: a stale status would offer actions the API then rejects.
 */
export const reviewApi = {
  getReviews: (params?: GetAdminReviewsParams): Promise<PaginatedResult<AdminReview>> =>
    api.get<PaginatedResult<AdminReview>>(API_ROUTES.ADMIN.REVIEWS, {
      params: {
        page: params?.page,
        limit: params?.limit ?? 20,
        status: params?.status,
        ...filterParams(params),
        ...SORT[params?.sort ?? 'newest'],
      },
      cache: 'no-store',
    }),

  getCounts: (params?: GetAdminReviewsParams): Promise<ReviewStatusCounts> =>
    api.get<ReviewStatusCounts>(reviewAdminRoutes.counts, {
      params: filterParams(params),
      cache: 'no-store',
    }),

  getReviewById: (reviewId: string): Promise<AdminReview> =>
    api.get<AdminReview>(reviewAdminRoutes.byId(reviewId), {
      cache: 'no-store',
    }),

  getModerationHistory: (reviewId: string): Promise<ReviewModerationEvent[]> =>
    api.get<ReviewModerationEvent[]>(reviewAdminRoutes.moderationHistory(reviewId), {
      cache: 'no-store',
    }),

  approve: (reviewId: string, body: AdminReviewModerationInput = {}) =>
    api.post<AdminReview>(reviewAdminRoutes.approve(reviewId), body),

  reject: (reviewId: string, body: AdminReviewModerationInput) =>
    api.post<AdminReview>(reviewAdminRoutes.reject(reviewId), body),

  hide: (reviewId: string, body: AdminReviewModerationInput) =>
    api.post<AdminReview>(reviewAdminRoutes.hide(reviewId), body),

  restore: (reviewId: string, body: AdminReviewModerationInput = {}) =>
    api.post<AdminReview>(reviewAdminRoutes.restore(reviewId), body),

  approveRevision: (reviewId: string, revisionId: string, body: AdminReviewModerationInput = {}) =>
    api.post<AdminReview>(reviewAdminRoutes.approveRevision(reviewId, revisionId), body),

  rejectRevision: (reviewId: string, revisionId: string, body: AdminReviewModerationInput) =>
    api.post<AdminReview>(reviewAdminRoutes.rejectRevision(reviewId, revisionId), body),
};
