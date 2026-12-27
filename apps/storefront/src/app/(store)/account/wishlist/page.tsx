import type { Metadata } from 'next';
import { WishlistGrid } from '@/app/(store)/account/_components/WishlistGrid';
import { getWishlist } from '@/app/(store)/account/_lib/api/account';
import { strings } from '@/app/(store)/account/strings';

export const metadata: Metadata = {
  title: `${strings.wishlist.title} | timmbr`,
};

export default async function WishlistPage() {
  const wishlist = await getWishlist();
  return <WishlistGrid items={wishlist.items} />;
}
