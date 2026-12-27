'use client';

import { useEffect } from 'react';
import { Button, Center, Heading, Stack, Text } from '@timmbr/ui';

export default function RootError({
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
    <Center className="min-h-screen p-6">
      <Stack gap={4} align="center" className="max-w-md text-center">
        <Heading level={2}>Something went wrong</Heading>
        <Text color="muted">An unexpected error occurred while rendering this page.</Text>
        <Button onClick={reset}>Try again</Button>
      </Stack>
    </Center>
  );
}
