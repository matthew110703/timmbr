import React from 'react';
import { Rating, RichTextContent, Stack, Text } from '@timmbr/ui';
import { strings } from '../strings';
import type { ReviewMedia } from '../types';
import { ReviewMediaGallery } from './ReviewMediaGallery';

export interface ReviewContentValue {
  rating: number;
  title: string | null;
  comment: string | null;
  media: ReviewMedia[];
}

/** What the customer wrote: rating, headline, comment (sanitized HTML) and media. */
export function ReviewContent({
  value,
  headingLevel = 'h2',
  compact = false,
}: {
  value: ReviewContentValue;
  headingLevel?: 'h2' | 'h3';
  compact?: boolean;
}) {
  const Heading = headingLevel;
  return (
    <Stack gap={compact ? 2 : 3}>
      <Rating
        value={value.rating}
        display="stars"
        size={compact ? 'sm' : 'md'}
        label={strings.detail.ratedOutOf(value.rating)}
      />
      <Heading
        className={
          compact ? 'text-body-1 font-semibold' : 'text-subtitle-1 font-semibold text-foreground'
        }
      >
        {value.title?.trim() || strings.detail.noTitle}
      </Heading>
      {value.comment?.trim() ? (
        <RichTextContent content={value.comment} className="text-body-2 text-foreground" />
      ) : (
        <Text variant="body-2" foreground="muted" className="italic">
          {strings.detail.noComment}
        </Text>
      )}
      {value.media.length > 0 ? (
        <ReviewMediaGallery media={value.media} size={compact ? 'sm' : 'md'} />
      ) : null}
    </Stack>
  );
}
