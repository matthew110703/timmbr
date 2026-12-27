import React from 'react';
import { safeApiCall } from '@timmbr/utils';
import { reviewApi } from './api';
import { ReviewListView } from './components';
import { parseReviewQuery, toApiParams } from './lib/reviewQuery';
import { strings } from './strings';

export const metadata = {
  title: strings.metadata.title,
  description: strings.metadata.description,
};

interface ReviewsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The URL is the single source of truth: tabs, filters and pages are links the server renders. */
export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const query = parseReviewQuery(await searchParams);
  const params = toApiParams(query);

  const [list, counts] = await Promise.all([
    safeApiCall(
      () => reviewApi.getReviews(params),
      {
        data: [],
        meta: {
          page: 1,
          limit: query.limit,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      },
      '[ReviewsPage]',
    ),
    safeApiCall(() => reviewApi.getCounts(params), null, '[ReviewsPage:counts]'),
  ]);

  return <ReviewListView query={query} reviews={list.data} meta={list.meta} counts={counts} />;
}
