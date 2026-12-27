'use client';

import React from 'react';
import Image from 'next/image';
import { Badge, Inline, Rating, Stack, Text, type CellContext, type ColumnDef } from '@timmbr/ui';
import { ImageIcon, Package } from 'lucide-react';
import { formatDateTime } from './lib/formatDateTime';
import { plainText } from './lib/plainText';
import { strings } from './strings';
import { ReviewStatusBadge } from './components/ReviewStatusBadge';
import type { AdminReview } from './types';

type Cell = CellContext<AdminReview, unknown>;

export function createReviewColumns(): ColumnDef<AdminReview>[] {
  return [
    {
      id: 'review',
      enableSorting: false,
      header: strings.table.review,
      cell: ({ row }: Cell) => {
        const review = row.original;
        const excerpt = plainText(review.comment);
        return (
          <Stack gap={1} className="py-1 min-w-[260px] max-w-[460px]">
            <Inline gap={2} align="center" wrap>
              <Rating
                value={review.rating}
                display="stars"
                label={strings.detail.ratedOutOf(review.rating)}
              />
              {review.pendingRevision ? (
                <Badge variant="info" size="sm">
                  {strings.table.editPending}
                </Badge>
              ) : null}
            </Inline>
            <Text variant="body-2" className="font-semibold truncate">
              {review.title?.trim() || strings.table.noTitle}
            </Text>
            <Text variant="body-3" foreground="muted" className="line-clamp-2">
              {excerpt || strings.table.noComment}
            </Text>
            {review.media.length > 0 ? (
              <Inline gap={1} align="center" className="text-muted-foreground">
                <ImageIcon className="size-3.5" aria-hidden />
                <Text variant="body-3" foreground="muted">
                  {strings.table.mediaCount(review.media.length)}
                </Text>
              </Inline>
            ) : null}
          </Stack>
        );
      },
    },
    {
      id: 'product',
      enableSorting: false,
      header: strings.table.product,
      cell: ({ row }: Cell) => {
        const product = row.original.product;
        return (
          <Inline gap={2} align="center" className="min-w-[180px] max-w-[260px]">
            <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted/40 flex items-center justify-center">
              {product?.thumbnailUrl ? (
                <Image
                  src={product.thumbnailUrl}
                  alt=""
                  fill
                  sizes="40px"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <Package className="size-4 text-muted-foreground" aria-hidden />
              )}
            </div>
            <Text variant="body-2" className="truncate">
              {product?.title ?? row.original.productId}
            </Text>
          </Inline>
        );
      },
    },
    {
      id: 'author',
      enableSorting: false,
      header: strings.table.author,
      cell: ({ row }: Cell) => (
        <Text variant="body-2" className="truncate max-w-[160px]">
          {row.original.reviewer?.name ?? row.original.authorName}
        </Text>
      ),
    },
    {
      accessorKey: 'status',
      enableSorting: false,
      header: strings.table.status,
      cell: ({ row }: Cell) => <ReviewStatusBadge status={row.original.status} />,
    },
    {
      id: 'createdAt',
      enableSorting: false,
      header: strings.table.createdAt,
      cell: ({ row }: Cell) => (
        <span className="text-sm text-muted-foreground whitespace-nowrap">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
  ];
}
