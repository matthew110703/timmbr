import type { Metadata } from 'next';
import { SecuritySections } from '@/app/(store)/account/_components/SecuritySections';
import { requireUser } from '@/app/(store)/account/_lib/session';
import { strings } from '@/app/(store)/account/strings';

export const metadata: Metadata = {
  title: `${strings.security.title} | timmbr`,
};

export default async function SecurityPage() {
  // Shared with the layout's call (cached per request).
  const user = await requireUser();
  return <SecuritySections user={user} />;
}
