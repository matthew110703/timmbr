import React from 'react';
import { Card, CardContent, CardHeader, Skeleton, Stack } from '@timmbr/ui';

/** Mirrors ReviewDetailView: header with actions, content card, details + history aside. */
export default function ReviewDetailLoading() {
  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3">
      <Skeleton variant="text" className="h-4 w-20" />
      <div className="flex items-center justify-between gap-3">
        <Stack gap={2}>
          <Skeleton variant="text" className="h-7 w-64" />
          <Skeleton variant="text" className="h-4 w-48" />
        </Stack>
        <div className="flex gap-2">
          <Skeleton variant="rectangular" className="h-9 w-24 rounded-md" />
          <Skeleton variant="rectangular" className="h-9 w-24 rounded-md" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <Skeleton variant="text" className="h-5 w-28" />
            <Skeleton variant="text" className="h-6 w-72" />
            <Skeleton variant="text" lines={4} />
            <div className="flex gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} variant="rectangular" className="size-24 rounded-md" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Stack gap={4}>
          <Card>
            <CardHeader>
              <Skeleton variant="text" className="h-5 w-20" />
            </CardHeader>
            <CardContent className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} variant="text" className="h-4 w-full" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton variant="text" className="h-5 w-36" />
            </CardHeader>
            <CardContent>
              <Skeleton variant="text" lines={3} />
            </CardContent>
          </Card>
        </Stack>
      </div>
    </div>
  );
}
