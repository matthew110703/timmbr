import React, { cache } from 'react';
import { notFound } from 'next/navigation';
import { Alert } from '@timmbr/ui';
import { ApiError } from '@/lib/api';
import { reviewApi } from '../api';
import { ReviewDetailView } from '../components/ReviewDetailView';
import { strings } from '../strings';

interface ReviewDetailPageProps {
  params: Promise<{ reviewId: string }>;
}

/** Shared by metadata and the page so the review is fetched once per request. */
const loadReview = cache((reviewId: string) => reviewApi.getReviewById(reviewId));

const isNotFound = (err: unknown) =>
  err instanceof ApiError && (err.statusCode === 404 || err.statusCode === 400);

export async function generateMetadata({ params }: ReviewDetailPageProps) {
  const { reviewId } = await params;
  try {
    const review = await loadReview(reviewId);
    return {
      title: strings.metadata.detailTitle(review.title?.trim() || strings.detail.noTitle),
    };
  } catch {
    return { title: strings.metadata.title };
  }
}

export default async function ReviewDetailPage({ params }: ReviewDetailPageProps) {
  const { reviewId } = await params;

  const result = await Promise.all([
    loadReview(reviewId),
    // History is secondary: the review is still moderatable without it.
    reviewApi.getModerationHistory(reviewId).catch(() => []),
  ]).then(
    ([review, history]) => ({ review, history }),
    (err: unknown) => ({ err }),
  );

  if ('err' in result) {
    if (isNotFound(result.err)) notFound();
    return (
      <Alert variant="destructive" title={strings.error.title}>
        {result.err instanceof Error ? result.err.message : strings.error.title}
      </Alert>
    );
  }

  return <ReviewDetailView initialReview={result.review} initialHistory={result.history} />;
}
