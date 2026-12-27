'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataList,
  DataListItem,
  DataListLabel,
  DataListValue,
  Inline,
  Stack,
  Text,
  toast,
} from '@timmbr/ui';
import { ArrowLeft, ExternalLink, Package, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components';
import { ApiError } from '@/lib/api';
import { reviewApi } from '../api';
import { formatDateTime } from '../lib/formatDateTime';
import {
  getRevisionCommands,
  getStatusCommands,
  type ReviewModerationCommand,
} from '../lib/moderationActions';
import { strings } from '../strings';
import type { AdminReview, ReviewModerationEvent } from '../types';
import { ModerationActionDialog } from './ModerationActionDialog';
import { ReviewContent } from './ReviewContent';
import { ReviewStatusBadge } from './ReviewStatusBadge';
import { RevisionReviewCard } from './RevisionReviewCard';

const copy = strings.detail;

export interface ReviewDetailViewProps {
  initialReview: AdminReview;
  initialHistory: ReviewModerationEvent[];
}

function runCommand(
  review: AdminReview,
  command: ReviewModerationCommand,
  reason?: string,
): Promise<AdminReview> {
  const body = { reason };
  switch (command.kind) {
    case 'approve':
      return reviewApi.approve(review.id, body);
    case 'reject':
      return reviewApi.reject(review.id, body);
    case 'hide':
      return reviewApi.hide(review.id, body);
    case 'restore':
      return reviewApi.restore(review.id, body);
    case 'approveRevision':
      return reviewApi.approveRevision(review.id, command.revisionId!, body);
    case 'rejectRevision':
      return reviewApi.rejectRevision(review.id, command.revisionId!, body);
  }
}

function actionLabel(action: string): string {
  const labels = strings.moderationAction;
  return action in labels ? labels[action as keyof typeof labels] : action;
}

function HistoryTimeline({ history }: { history: ReviewModerationEvent[] }) {
  if (history.length === 0) {
    return (
      <Text variant="body-3" foreground="muted">
        {copy.noHistory}
      </Text>
    );
  }
  return (
    <ol className="relative ml-1.5 border-l border-border">
      {history.map((event) => (
        <li key={event.id} className="relative pb-4 pl-4 last:pb-0">
          <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-primary/60 ring-4 ring-card" />
          <Stack gap={0.5}>
            <Text variant="body-2" className="font-semibold">
              {actionLabel(event.action)}
            </Text>
            {event.reason ? (
              <Text variant="body-3" className="whitespace-pre-wrap">
                {event.reason}
              </Text>
            ) : null}
            <Text variant="body-3" foreground="subtle">
              {formatDateTime(event.createdAt)}
              {event.actor?.name ? ` · ${copy.by(event.actor.name)}` : null}
            </Text>
          </Stack>
        </li>
      ))}
    </ol>
  );
}

export const ReviewDetailView: React.FC<ReviewDetailViewProps> = ({
  initialReview,
  initialHistory,
}) => {
  const router = useRouter();
  const [review, setReview] = useState(initialReview);
  const [history, setHistory] = useState(initialHistory);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeCommand, setActiveCommand] = useState<ReviewModerationCommand | null>(null);

  const statusCommands = useMemo(() => getStatusCommands(review), [review]);
  const revisionCommands = useMemo(() => getRevisionCommands(review), [review]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [nextReview, nextHistory] = await Promise.all([
        reviewApi.getReviewById(review.id),
        reviewApi.getModerationHistory(review.id),
      ]);
      setReview(nextReview);
      setHistory(nextHistory);
    } catch {
      toast.error(strings.toasts.refreshFailed);
    } finally {
      setIsRefreshing(false);
    }
  }, [review.id]);

  const confirm = async (reason?: string) => {
    if (!activeCommand) return;
    const command = activeCommand;
    setIsSubmitting(true);
    try {
      setReview(await runCommand(review, command, reason));
      setActiveCommand(null);
      toast.success(strings.toasts[command.kind]);
      // Secondary refreshes: their failure must not read as a failed action.
      reviewApi
        .getModerationHistory(review.id)
        .then(setHistory)
        .catch(() => undefined);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.statusCode === 422) {
        // Someone else moderated it first: show the current state instead.
        setActiveCommand(null);
        toast.error(strings.toasts.outdated);
        void refresh();
      } else {
        toast.error(
          err instanceof Error && err.message ? err.message : strings.toasts.actionFailed,
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const author = review.reviewer?.name ?? review.authorName;
  const productTitle = review.product?.title ?? review.productId;

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <PageHeader
          breadcrumbs={
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-4" aria-hidden />
              {copy.backToReviews}
            </Link>
          }
          title={review.title?.trim() || copy.noTitle}
          description={copy.byline(author, productTitle)}
          badge={<ReviewStatusBadge status={review.status} />}
          action={
            <Inline gap={2} wrap align="center">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RefreshCw className="size-4" aria-hidden />}
                loading={isRefreshing}
                onClick={() => void refresh()}
              >
                {copy.refresh}
              </Button>
              {statusCommands.map((command) => (
                <Button
                  key={command.kind}
                  size="sm"
                  variant={command.destructive ? 'destructive-outline' : 'default'}
                  onClick={() => setActiveCommand(command)}
                >
                  {copy[command.kind as 'approve' | 'reject' | 'hide' | 'restore']}
                </Button>
              ))}
            </Inline>
          }
        />
      </div>

      <div className="grid min-h-0 w-full flex-1 grid-cols-1 gap-4 overflow-y-auto xl:grid-cols-[minmax(0,1fr)_22rem] xl:overflow-hidden">
        <div className="flex min-h-0 flex-col gap-4 xl:overflow-y-auto xl:pr-1">
          <RevisionReviewCard
            review={review}
            commands={revisionCommands}
            onCommand={setActiveCommand}
          />
          <Card>
            <CardContent className="pt-6">
              <ReviewContent value={review} />
            </CardContent>
          </Card>
        </div>

        <aside className="flex min-h-0 flex-col gap-4 xl:overflow-y-auto">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>{copy.detailsTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <Stack gap={4}>
                {review.product ? (
                  <Link
                    href={`/products/${review.product.id}`}
                    className="group flex items-center gap-3 rounded-lg border border-border p-2 transition-colors hover:bg-muted/40"
                  >
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted/40 flex items-center justify-center">
                      {review.product.thumbnailUrl ? (
                        <Image
                          src={review.product.thumbnailUrl}
                          alt=""
                          fill
                          sizes="48px"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <Package className="size-5 text-muted-foreground" aria-hidden />
                      )}
                    </div>
                    <Stack gap={0.5} className="min-w-0 flex-1">
                      <Text variant="body-2" className="font-semibold truncate">
                        {review.product.title}
                      </Text>
                      <Text variant="body-3" foreground="muted">
                        {copy.openProduct}
                      </Text>
                    </Stack>
                    <ExternalLink
                      className="size-4 text-muted-foreground group-hover:text-foreground"
                      aria-hidden
                    />
                  </Link>
                ) : null}
                <DataList divided size="sm">
                  <DataListItem align="center">
                    <DataListLabel minWidth={110}>{copy.author}</DataListLabel>
                    <DataListValue>{author}</DataListValue>
                  </DataListItem>
                  <DataListItem align="center">
                    <DataListLabel minWidth={110}>{copy.order}</DataListLabel>
                    <DataListValue>
                      <Link
                        href={`/orders/${review.orderId}`}
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        {copy.openOrder}
                      </Link>
                    </DataListValue>
                  </DataListItem>
                  <DataListItem align="center">
                    <DataListLabel minWidth={110}>{copy.verifiedPurchase}</DataListLabel>
                    <DataListValue>
                      <Badge variant={review.verifiedPurchase ? 'success' : 'outline'} size="sm">
                        {review.verifiedPurchase ? copy.yes : copy.no}
                      </Badge>
                    </DataListValue>
                  </DataListItem>
                  <DataListItem align="center">
                    <DataListLabel minWidth={110}>{copy.helpfulCount}</DataListLabel>
                    <DataListValue className="tabular-nums">{review.helpfulCount}</DataListValue>
                  </DataListItem>
                  <DataListItem align="center">
                    <DataListLabel minWidth={110}>{copy.createdAt}</DataListLabel>
                    <DataListValue>{formatDateTime(review.createdAt)}</DataListValue>
                  </DataListItem>
                  <DataListItem align="center">
                    <DataListLabel minWidth={110}>{copy.updatedAt}</DataListLabel>
                    <DataListValue>{formatDateTime(review.updatedAt)}</DataListValue>
                  </DataListItem>
                </DataList>
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>{copy.historyTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <HistoryTimeline history={history} />
            </CardContent>
          </Card>
        </aside>
      </div>

      <ModerationActionDialog
        key={activeCommand ? `${activeCommand.kind}-${activeCommand.revisionId ?? ''}` : 'closed'}
        command={activeCommand}
        onOpenChange={(open) => {
          if (!open) setActiveCommand(null);
        }}
        isSubmitting={isSubmitting}
        onConfirm={confirm}
      />
    </div>
  );
};
