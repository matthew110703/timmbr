import Link from 'next/link';
import { Button, Center, Heading, Stack, Text } from '@timmbr/ui';

export default function NotFound() {
  return (
    <Center className="min-h-screen p-6">
      <Stack gap={4} align="center" className="max-w-md text-center">
        <Heading level={2}>Page not found</Heading>
        <Text color="muted">The requested console page could not be found.</Text>
        <Button asChild>
          <Link href="/overview">Return to overview</Link>
        </Button>
      </Stack>
    </Center>
  );
}
