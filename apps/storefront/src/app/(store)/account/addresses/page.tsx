import type { Metadata } from 'next';
import { AddressList } from '@/app/(store)/account/_components/AddressList';
import { listAddresses } from '@/app/(store)/account/_lib/api/account';
import { strings } from '@/app/(store)/account/strings';

export const metadata: Metadata = {
  title: `${strings.addresses.title} | timmbr`,
};

export default async function AddressesPage() {
  const addresses = await listAddresses();
  return <AddressList addresses={addresses} />;
}
