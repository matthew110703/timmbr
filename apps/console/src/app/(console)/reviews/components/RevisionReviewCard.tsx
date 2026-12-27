import React from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Inline,
  Stack,
  Text,
} from '@timmbr/ui';
import { strings } from '../strings';
import type { ReviewModerationCommand } from '../lib/moderationActions';
import type { AdminReview } from '../types';
import { ReviewContent } from './ReviewContent';

const copy = strings.detail.revision;

type ChangedField = keyof typeof copy.changed;

function changedFields(review: AdminReview): ChangedField[] {
  const revision = review.pendingRevision!;
  const changed: ChangedField[] = [];
  if (revision.rating !== review.rating) changed.push('rating');
  if ((revision.title ?? '') !== (review.title ?? '')) changed.push('title');
  if ((revision.comment ?? '') !== (review.comment ?? '')) changed.push('comment');
  const urls = (media: AdminReview['media']) =>
    media
      .map((m) => m.url)
      .sort()
      .join('|');
  if (urls(revision.media) !== urls(review.media)) changed.push('media');
  return changed;
}

/** The customer's held edit next to what is live, with its own approve / reject. */
export function RevisionReviewCard({
  review,
  commands,
  onCommand,
}: {
  review: AdminReview;
  commands: ReviewModerationCommand[];
  onCommand: (command: ReviewModerationCommand) => void;
}) {
  const revision = review.pendingRevision;
  if (!revision) return null;
  const changed = changedFields(review);

  const column = (label: string, emphasis: boolean, children: React.ReactNode) => (
    <Stack
      gap={3}
      className={
        emphasis
          ? 'rounded-lg border border-info/40 bg-info/5 p-4'
          : 'rounded-lg border border-border bg-muted/30 p-4'
      }
    >
      <Text
        variant="body-3"
        weight="semibold"
        foreground={emphasis ? 'default' : 'muted'}
        className="uppercase tracking-wide"
      >
        {label}
      </Text>
      {children}
    </Stack>
  );

  return (
    <Card className="border-info/50">
      <CardHeader className="pb-3">
        <Inline justify="between" align="start" gap={3} wrap>
          <Stack gap={1}>
            <CardTitle>{copy.title}</CardTitle>
            <CardDescription>{copy.description}</CardDescription>
            {changed.length > 0 ? (
              <Inline gap={1} wrap className="pt-1">
                {changed.map((field) => (
                  <Badge key={field} variant="info" size="sm">
                    {copy.changed[field]}
                  </Badge>
                ))}
              </Inline>
            ) : null}
          </Stack>
          <Inline gap={2}>
            {commands.map((command) => (
              <Button
                key={command.kind}
                size="sm"
                variant={command.destructive ? 'destructive-outline' : 'default'}
                onClick={() => onCommand(command)}
              >
                {command.kind === 'approveRevision' ? copy.approve : copy.reject}
              </Button>
            ))}
          </Inline>
        </Inline>
      </CardHeader>
      <CardContent>
        <Stack gap={3}>
          {review.status === 'HIDDEN' ? (
            <Alert variant="warning" size="sm">
              {copy.hiddenNote}
            </Alert>
          ) : null}
          <div className="grid gap-3 lg:grid-cols-2">
            {column(
              copy.current,
              false,
              <ReviewContent value={review} headingLevel="h3" compact />,
            )}
            {column(
              copy.proposed,
              true,
              <ReviewContent value={revision} headingLevel="h3" compact />,
            )}
          </div>
        </Stack>
      </CardContent>
    </Card>
  );
}
