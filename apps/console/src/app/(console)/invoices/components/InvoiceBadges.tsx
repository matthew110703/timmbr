import React from 'react';
import { Badge } from '@timmbr/ui';
import { strings } from '../strings';
import type { InvoiceEmailStatus, InvoicePdfStatus, InvoiceStatus } from '../types';

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge variant={status === 'ISSUED' ? 'success' : 'destructive'} size="sm" dot>
      {strings.status[status] ?? status}
    </Badge>
  );
}

export function InvoicePdfStatusBadge({ status }: { status: InvoicePdfStatus }) {
  const variant =
    status === 'READY'
      ? 'success'
      : status === 'FAILED'
        ? 'destructive'
        : status === 'PROCESSING'
          ? 'brand'
          : 'warning';
  return (
    <Badge variant={variant} size="sm" dot>
      {strings.pdfStatus[status] ?? status}
    </Badge>
  );
}

export function InvoiceEmailStatusBadge({ status }: { status: InvoiceEmailStatus }) {
  const variant = status === 'SENT' ? 'success' : status === 'FAILED' ? 'destructive' : 'subtle';
  return (
    <Badge variant={variant} size="sm" dot>
      {strings.emailStatus[status] ?? status}
    </Badge>
  );
}
