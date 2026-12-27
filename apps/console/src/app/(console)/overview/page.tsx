import Link from 'next/link';
import { cookies } from 'next/headers';
import {
  Stack,
  Grid,
  Card,
  Stat,
  StatLabel,
  StatValue,
  StatHelpText,
  Inline,
  Text,
  Button,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  EmptyState,
} from '@timmbr/ui';
import { ArrowRight, ShoppingBag, Package, MessageSquareText } from 'lucide-react';
import { PageHeader } from '@/components';
import { ACCESS_TOKEN_COOKIE_NAME } from '@/lib/auth/cookies';
import { authApi } from '@/app/(auth)/_lib';
import { CONSOLE_PERMISSIONS, hasPermission } from '@/lib/auth/permissions';
import { orderApi } from '@/app/(console)/orders/api';
import { productApi } from '@/app/(console)/products/api';
import { reviewApi } from '@/app/(console)/reviews/api';
import { OrderStatusBadge } from '@/app/(console)/orders/components/OrderStatusBadge';
import { formatDateTime, formatMoney } from '@/app/(console)/orders/lib/formatMoney';
import { strings } from './strings';

export const metadata = {
  title: strings.metadata.title,
  description: strings.metadata.description,
};

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const user = await authApi.getProfile(token);

  const canReadOrders = hasPermission(user, CONSOLE_PERMISSIONS.ORDERS_READ);
  const canReadCatalog = hasPermission(user, CONSOLE_PERMISSIONS.CATALOG_READ);
  const canReadReviews = user?.role === 'ADMIN' || user?.role === 'MASTER';

  const [ordersRes, productsRes, reviewsRes] = await Promise.allSettled([
    canReadOrders ? orderApi.getDashboardStats() : Promise.resolve(null),
    canReadCatalog ? productApi.getStats() : Promise.resolve(null),
    canReadReviews ? reviewApi.getCounts() : Promise.resolve(null),
  ]);

  const orderStats = ordersRes.status === 'fulfilled' ? ordersRes.value : null;
  const productStats = productsRes.status === 'fulfilled' ? productsRes.value : null;
  const reviewCounts = reviewsRes.status === 'fulfilled' ? reviewsRes.value : null;

  const hasAnyWidget = Boolean(orderStats || productStats || reviewCounts);

  return (
    <div className="h-full overflow-y-auto pr-1">
      <Stack gap={6} className="pb-6">
        <PageHeader title={strings.title} description={strings.subtitle} />

        {!hasAnyWidget ? (
          <Card variant="outline" className="p-8">
            <EmptyState title={strings.title} description={strings.noWidgets} />
          </Card>
        ) : (
          <>
            {orderStats && (
              <Stack gap={3}>
                <Inline justify="between" align="center">
                  <Inline gap={2} align="center">
                    <ShoppingBag className="size-4 text-primary" />
                    <Text variant="body-1" weight="semibold">
                      {strings.sections.orders}
                    </Text>
                  </Inline>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/orders?status=CONFIRMED">
                      {strings.sections.viewAllOrders}
                      <ArrowRight className="size-3.5 ml-1" />
                    </Link>
                  </Button>
                </Inline>

                <Grid cols={{ base: 1, sm: 2, lg: 4 }} gap={4}>
                  <Link href="/orders?status=CONFIRMED" className="block">
                    <Stat className="h-full hover:border-primary/40 transition-colors">
                      <StatLabel>{strings.stats.newOrders}</StatLabel>
                      <StatValue>{orderStats.counts.newOrders}</StatValue>
                      <StatHelpText>{strings.stats.newOrdersHelp}</StatHelpText>
                    </Stat>
                  </Link>
                  <Link href="/orders?status=PROCESSING" className="block">
                    <Stat className="h-full hover:border-primary/40 transition-colors">
                      <StatLabel>{strings.stats.processing}</StatLabel>
                      <StatValue>{orderStats.counts.processing}</StatValue>
                      <StatHelpText>{strings.stats.processingHelp}</StatHelpText>
                    </Stat>
                  </Link>
                  <Link href="/orders?status=SHIPPED" className="block">
                    <Stat className="h-full hover:border-primary/40 transition-colors">
                      <StatLabel>{strings.stats.outForDelivery}</StatLabel>
                      <StatValue>{orderStats.counts.outForDelivery}</StatValue>
                      <StatHelpText>{strings.stats.outForDeliveryHelp}</StatHelpText>
                    </Stat>
                  </Link>
                  <Link href="/orders?status=DELIVERED" className="block">
                    <Stat className="h-full hover:border-primary/40 transition-colors">
                      <StatLabel>{strings.stats.completed}</StatLabel>
                      <StatValue>{orderStats.counts.completed}</StatValue>
                      <StatHelpText>{strings.stats.completedHelp}</StatHelpText>
                    </Stat>
                  </Link>
                </Grid>
              </Stack>
            )}

            {(productStats || reviewCounts) && (
              <Stack gap={3}>
                <Text variant="body-1" weight="semibold">
                  {strings.sections.catalogAndReviews}
                </Text>
                <Grid cols={{ base: 1, sm: 2 }} gap={4}>
                  {productStats && (
                    <Link href="/products" className="block">
                      <Stat className="h-full hover:border-primary/40 transition-colors">
                        <Inline justify="between" align="center">
                          <StatLabel>{strings.stats.activeProducts}</StatLabel>
                          <Package className="size-4 text-muted-foreground" />
                        </Inline>
                        <StatValue>{productStats.active}</StatValue>
                        <StatHelpText>
                          {strings.stats.productsHelp(productStats.total, productStats.draft)}
                        </StatHelpText>
                      </Stat>
                    </Link>
                  )}

                  {reviewCounts && (
                    <Link href="/reviews?status=PENDING" className="block">
                      <Stat className="h-full hover:border-primary/40 transition-colors">
                        <Inline justify="between" align="center">
                          <StatLabel>{strings.stats.pendingReviews}</StatLabel>
                          <MessageSquareText className="size-4 text-muted-foreground" />
                        </Inline>
                        <StatValue>{reviewCounts.PENDING}</StatValue>
                        <StatHelpText>
                          {strings.stats.reviewsHelp(reviewCounts.PUBLISHED)}
                        </StatHelpText>
                      </Stat>
                    </Link>
                  )}
                </Grid>
              </Stack>
            )}

            {orderStats && (
              <Card variant="outline" padding="none" className="overflow-hidden">
                <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                  <Text variant="body-1" weight="semibold">
                    {strings.sections.recentOrders}
                  </Text>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/orders">{strings.sections.viewAllOrders}</Link>
                  </Button>
                </div>

                {orderStats.recentOrders.length === 0 ? (
                  <div className="p-8 text-center">
                    <Text variant="body-2" foreground="muted">
                      {strings.table.empty}
                    </Text>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{strings.table.order}</TableHead>
                        <TableHead>{strings.table.customer}</TableHead>
                        <TableHead>{strings.table.status}</TableHead>
                        <TableHead>{strings.table.items}</TableHead>
                        <TableHead className="text-right">{strings.table.total}</TableHead>
                        <TableHead>{strings.table.placed}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orderStats.recentOrders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell>
                            <Link
                              href={`/orders/${order.id}`}
                              className="font-mono text-sm font-semibold text-primary hover:underline"
                            >
                              {order.orderNumber}
                            </Link>
                            {!order.acknowledgedAt && order.status === 'CONFIRMED' && (
                              <Badge variant="warning" size="sm" className="ml-2">
                                New
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Stack gap={0}>
                              <Text variant="body-2" weight="medium">
                                {order.customer?.name || '—'}
                              </Text>
                              <Text variant="caption" foreground="muted">
                                {order.customer?.email || '—'}
                              </Text>
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <OrderStatusBadge status={order.status} />
                          </TableCell>
                          <TableCell>{order.itemsCount}</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatMoney(order.grandTotal, order.currency)}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs">
                            {formatDateTime(order.placedAt ?? order.createdAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Card>
            )}
          </>
        )}
      </Stack>
    </div>
  );
}
