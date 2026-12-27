'use client';

import React from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Stack, Text } from '@timmbr/ui';
import { formatDateTime, formatMoney } from '@/app/(console)/orders/lib/formatMoney';
import { strings } from './strings';
import type { AdminInvoiceListItem } from './types';
import {
  InvoiceEmailStatusBadge,
  InvoicePdfStatusBadge,
  InvoiceStatusBadge,
} from './components/InvoiceBadges';

export function createInvoiceColumns(): ColumnDef<AdminInvoiceListItem>[] {
  return [
    {
      accessorKey: 'invoiceNumber',
      header: strings.table.invoiceNumber,
      cell: ({ row }) => (
        <Stack gap={0}>
          <Text variant="body-2" weight="semibold" className="font-mono">
            {row.original.invoiceNumber}
          </Text>
          <Text variant="caption" foreground="muted">
            {row.original.financialYear}
          </Text>
        </Stack>
      ),
    },
    {
      accessorKey: 'customerName',
      header: strings.table.customer,
      cell: ({ row }) => (
        <Stack gap={0} className="min-w-0">
          <Text variant="body-2" weight="medium" className="truncate">
            {row.original.customerName || '—'}
          </Text>
          <Text variant="caption" foreground="muted" className="truncate">
            {row.original.customerEmail || '—'}
          </Text>
        </Stack>
      ),
    },
    {
      accessorKey: 'taxRegime',
      header: strings.table.regime,
      cell: ({ row }) => (
        <Text variant="caption" foreground="muted">
          {row.original.taxRegime === 'INTRA_STATE' ? 'CGST+SGST' : 'IGST'}
        </Text>
      ),
    },
    {
      accessorKey: 'status',
      header: strings.table.status,
      cell: ({ row }) => <InvoiceStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'pdfStatus',
      header: strings.table.pdfStatus,
      cell: ({ row }) => <InvoicePdfStatusBadge status={row.original.pdfStatus} />,
    },
    {
      accessorKey: 'emailStatus',
      header: strings.table.emailStatus,
      cell: ({ row }) => <InvoiceEmailStatusBadge status={row.original.emailStatus} />,
    },
    {
      accessorKey: 'grandTotal',
      header: () => <div className="text-right">{strings.table.total}</div>,
      cell: ({ row }) => (
        <div className="text-right font-medium tabular-nums">
          {formatMoney(row.original.grandTotal, row.original.currency)}
        </div>
      ),
    },
    {
      accessorKey: 'issuedAt',
      header: strings.table.issuedAt,
      cell: ({ row }) => (
        <Text variant="caption" foreground="muted">
          {formatDateTime(row.original.issuedAt)}
        </Text>
      ),
    },
  ];
}
