'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AuthModalHost, type AuthModalHostProps } from '@timmbr/auth';

export function StorefrontAuthHost(props: Omit<AuthModalHostProps, 'onNavigate'>) {
  const router = useRouter();
  const handleNavigate = useCallback(
    (href: string) => {
      router.replace(href);
      router.refresh();
    },
    [router],
  );

  return <AuthModalHost {...props} onNavigate={handleNavigate} />;
}
