'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Inline,
  Text,
} from '@timmbr/ui';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { strings } from '../strings';
import type { ReviewMedia } from '../types';

const copy = strings.detail.media;

/**
 * Thumbnails that open a viewer (photos full size, videos playable). Images are
 * unoptimized: review media can come from any storage host core is set up with.
 */
export function ReviewMediaGallery({
  media,
  size = 'md',
}: {
  media: ReviewMedia[];
  size?: 'sm' | 'md';
}) {
  const [open, setOpen] = useState<number | null>(null);
  const items = [...media].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  if (items.length === 0) {
    return (
      <Text variant="body-3" foreground="muted">
        {copy.none}
      </Text>
    );
  }

  const step = (delta: number) =>
    setOpen((i) => (i === null ? i : (i + delta + items.length) % items.length));
  const current = open === null ? null : items[open];
  const tile = size === 'sm' ? 'size-16' : 'size-24';

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={copy.open(i + 1, items.length, item.kind)}
              className={`group relative block ${tile} overflow-hidden rounded-md border border-border bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
            >
              {item.kind === 'IMAGE' || item.thumbnailUrl ? (
                <Image
                  src={item.thumbnailUrl ?? item.url}
                  alt=""
                  fill
                  sizes="96px"
                  unoptimized
                  className="object-cover transition-transform group-hover:scale-105"
                />
              ) : (
                <video
                  src={item.url}
                  preload="metadata"
                  muted
                  className="size-full object-cover"
                  aria-hidden
                />
              )}
              {item.kind === 'VIDEO' ? (
                <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Play className="size-5 fill-white text-white" aria-hidden />
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent
          className="max-w-3xl gap-4 p-4 sm:p-6"
          onKeyDown={(event: React.KeyboardEvent) => {
            if (event.key === 'ArrowRight') step(1);
            if (event.key === 'ArrowLeft') step(-1);
          }}
        >
          <DialogTitle className="pr-10">{copy.dialogTitle}</DialogTitle>
          <DialogDescription>
            {open !== null ? copy.position(open + 1, items.length) : null}
          </DialogDescription>
          {current ? (
            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-black">
              {current.kind === 'VIDEO' ? (
                <video
                  key={current.id}
                  src={current.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-full max-w-full"
                />
              ) : (
                <Image
                  key={current.id}
                  src={current.url}
                  alt=""
                  fill
                  unoptimized
                  className="object-contain"
                />
              )}
            </div>
          ) : null}
          {items.length > 1 ? (
            <Inline justify="between">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ChevronLeft className="size-4" aria-hidden />}
                onClick={() => step(-1)}
              >
                {copy.previous}
              </Button>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ChevronRight className="size-4" aria-hidden />}
                onClick={() => step(1)}
              >
                {copy.next}
              </Button>
            </Inline>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
