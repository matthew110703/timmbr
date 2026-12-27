'use client';

import { useEffect } from 'react';
import { Alert, AlertDescription, AlertTitle, Button, Center, Stack } from '@timmbr/ui';

export default function ConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Center className="min-h-[60vh] p-6">
      <Stack gap={4} className="w-full max-w-md">
        <Alert variant="destructive">
          <AlertTitle>Unable to load section</AlertTitle>
          <AlertDescription>
            {error.message || 'An unexpected error occurred in the console.'}
          </AlertDescription>
        </Alert>
        <Button onClick={reset}>Retry</Button>
      </Stack>
    </Center>
  );
}
