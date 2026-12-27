import {
  REVIEW_STATUSES,
  type GetAdminReviewsParams,
  type ReviewSortPreset,
  type ReviewStatus,
} from '../types';

/** "ALL" is explicit in the URL; no status means the moderation queue (Pending). */
export type ReviewStatusTab = ReviewStatus | 'ALL';
export const DEFAULT_STATUS_TAB: ReviewStatusTab = 'PENDING';

export const PAGE_SIZES = [10, 20, 50] as const;
const DEFAULT_LIMIT = 20;
const SORTS: ReviewSortPreset[] = ['newest', 'oldest', 'rating_desc', 'rating_asc'];

export interface ReviewQuery {
  tab: ReviewStatusTab;
  page: number;
  limit: number;
  search: string;
  rating?: number;
  hasPendingRevision: boolean;
  hasMedia: boolean;
  sort: ReviewSortPreset;
}

type RawParams = Record<string, string | string[] | undefined> | URLSearchParams;

function read(params: RawParams, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function positiveInt(raw: string | undefined): number | undefined {
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** One parser for the server page and the client toolbar, so they never disagree. */
export function parseReviewQuery(params: RawParams): ReviewQuery {
  const status = read(params, 'status')?.toUpperCase();
  const tab: ReviewStatusTab =
    status === 'ALL'
      ? 'ALL'
      : status && REVIEW_STATUSES.includes(status as ReviewStatus)
        ? (status as ReviewStatus)
        : DEFAULT_STATUS_TAB;
  const limit = positiveInt(read(params, 'limit'));
  const rating = positiveInt(read(params, 'rating'));
  const sort = read(params, 'sort') as ReviewSortPreset | undefined;
  const flag = (key: string) => ['true', '1'].includes(read(params, key) ?? '');

  return {
    tab,
    page: positiveInt(read(params, 'page')) ?? 1,
    limit: limit && (PAGE_SIZES as readonly number[]).includes(limit) ? limit : DEFAULT_LIMIT,
    search: read(params, 'search')?.trim() ?? '',
    rating: rating && rating <= 5 ? rating : undefined,
    hasPendingRevision: flag('hasPendingRevision'),
    hasMedia: flag('hasMedia'),
    sort: sort && SORTS.includes(sort) ? sort : 'newest',
  };
}

export function toApiParams(query: ReviewQuery): GetAdminReviewsParams {
  return {
    page: query.page,
    limit: query.limit,
    status: query.tab === 'ALL' ? undefined : query.tab,
    search: query.search || undefined,
    rating: query.rating,
    hasPendingRevision: query.hasPendingRevision,
    hasMedia: query.hasMedia,
    sort: query.sort,
  };
}

/** The list URL for a query, omitting defaults to keep links short. */
export function reviewListHref(query: ReviewQuery): string {
  const params = new URLSearchParams();
  if (query.tab !== DEFAULT_STATUS_TAB) params.set('status', query.tab);
  if (query.search) params.set('search', query.search);
  if (query.rating) params.set('rating', String(query.rating));
  if (query.hasPendingRevision) params.set('hasPendingRevision', 'true');
  if (query.hasMedia) params.set('hasMedia', 'true');
  if (query.sort !== 'newest') params.set('sort', query.sort);
  if (query.limit !== DEFAULT_LIMIT) params.set('limit', String(query.limit));
  if (query.page > 1) params.set('page', String(query.page));
  const qs = params.toString();
  return qs ? `/reviews?${qs}` : '/reviews';
}

export function isFiltered(query: ReviewQuery): boolean {
  return Boolean(query.search || query.rating || query.hasPendingRevision || query.hasMedia);
}
