import {
  getProductReviewEligibility,
  getProductReviews,
} from '@/app/(store)/(catalog)/_lib/api/reviews';
import type { ProductReviewSummary } from '@/app/(store)/(catalog)/_lib/api/review-types';
import { getAccessToken } from '@/app/(store)/(catalog)/_lib/session';
import { deriveWriteReviewCtaIntent } from '@/app/(store)/(catalog)/_lib/review-write-cta';
import { strings } from '@/app/(store)/(catalog)/products/[slug]/strings';
import { ProductReviewsSection } from './ProductReviewsSection';

/**
 * Server half of the PDP reviews: first page plus the shopper's eligibility,
 * streamed behind a Suspense boundary so reviews never delay the buy box.
 */
export async function ProductReviews({
  productId,
  productSlug,
  summary,
}: {
  productId: string;
  productSlug: string;
  summary: ProductReviewSummary;
}) {
  const accessToken = await getAccessToken();
  const [firstPage, eligibility] = await Promise.all([
    getProductReviews(productId, { page: 1, limit: 10 }, accessToken).catch(() => null),
    accessToken ? getProductReviewEligibility(productId, accessToken) : null,
  ]);

  if (!firstPage) {
    return (
      <p className="text-body-2 text-muted-foreground" role="status">
        {strings.reviews.errors.unavailable}
      </p>
    );
  }

  return (
    <ProductReviewsSection
      productId={productId}
      productSlug={productSlug}
      writeReviewIntent={deriveWriteReviewCtaIntent(eligibility, Boolean(accessToken))}
      summary={summary}
      initial={firstPage}
    />
  );
}
