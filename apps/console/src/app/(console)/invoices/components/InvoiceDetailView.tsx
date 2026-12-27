'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Badge,
  Button,
  Card,
  DataList,
  DataListItem,
  DataListLabel,
  DataListValue,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Grid,
  Inline,
  Input,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  Textarea,
  toast,
} from '@timmbr/ui';
import { ArrowLeft, Ban, Download, ExternalLink, Mail, RefreshCw, RotateCcw } from 'lucide-react';
import { PageHeader, useIsMaster } from '@/components';
import { ApiError } from '@/lib/api';
import { formatDateTime, formatMoney } from '@/app/(console)/orders/lib/formatMoney';
import { invoiceApi } from '../api';
import { strings } from '../strings';
import type { InvoiceDetail } from '../types';
import {
  InvoiceEmailStatusBadge,
  InvoicePdfStatusBadge,
  InvoiceStatusBadge,
} from './InvoiceBadges';

export interface InvoiceDetailViewProps {
  initialInvoice: InvoiceDetail;
}

export const InvoiceDetailView: React.FC<InvoiceDetailViewProps> = ({ initialInvoice }) => {
  const isMaster = useIsMaster();
  const [invoice, setInvoice] = useState<InvoiceDetail>(initialInvoice);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRetryingPdf, setIsRetryingPdf] = useState(false);

  // Resend Email modal
  const [resendOpen, setResendOpen] = useState(false);
  const [recipientOverride, setRecipientOverride] = useState('');
  const [isResending, setIsResending] = useState(false);

  // Void Invoice modal (MASTER only)
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);

  const refreshInvoice = async () => {
    setIsRefreshing(true);
    try {
      const latest = await invoiceApi.getInvoiceById(invoice.id);
      setInvoice(latest);
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.refreshError;
      toast.error(strings.toasts.refreshError, msg);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const { downloadUrl } = await invoiceApi.getDownloadUrl(invoice.id);
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : strings.toasts.downloadError;
      toast.error(strings.toasts.downloadError, msg);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRetryPdf = async () => {
    setIsRetryingPdf(true);
    try {
      const updated = await invoiceApi.retryPdf(invoice.id);
      setInvoice(updated);
      toast.success(strings.toasts.retryPdfSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : strings.toasts.retryPdfError;
      toast.error(strings.toasts.retryPdfError, msg);
    } finally {
      setIsRetryingPdf(false);
    }
  };

  const handleResendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsResending(true);
    try {
      const trimmed = recipientOverride.trim();
      await invoiceApi.resendEmail(invoice.id, trimmed || undefined);
      toast.success(strings.toasts.resendEmailSuccess);
      setResendOpen(false);
      setRecipientOverride('');
      await refreshInvoice();
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : strings.toasts.resendEmailError;
      toast.error(strings.toasts.resendEmailError, msg);
    } finally {
      setIsResending(false);
    }
  };

  const handleVoidInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = voidReason.trim();
    if (trimmed.length < 5) return;
    setIsVoiding(true);
    try {
      const updated = await invoiceApi.voidInvoice(invoice.id, trimmed);
      setInvoice(updated);
      toast.success(strings.toasts.voidSuccess);
      setVoidOpen(false);
      setVoidReason('');
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.voidError;
      toast.error(strings.toasts.voidError, msg);
    } finally {
      setIsVoiding(false);
    }
  };

  const canRetryPdf = invoice.pdfStatus === 'FAILED' || invoice.pdfStatus === 'PENDING';

  return (
    <div className="h-full overflow-y-auto pr-1">
      <Stack gap={5} className="pb-8">
        <PageHeader
          breadcrumbs={
            <Link
              href="/invoices"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              {strings.detail.backToInvoices}
            </Link>
          }
          title={invoice.invoiceNumber}
          badge={
            <Inline gap={2} align="center">
              <InvoiceStatusBadge status={invoice.status} />
              <InvoicePdfStatusBadge status={invoice.pdfStatus} />
              <InvoiceEmailStatusBadge status={invoice.emailStatus} />
            </Inline>
          }
          action={
            <Inline gap={2} align="center" wrap>
              <Button
                variant="outline"
                size="sm"
                onClick={refreshInvoice}
                loading={isRefreshing}
                leftIcon={<RefreshCw className="size-3.5" />}
              >
                {strings.detail.refresh}
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/orders/${invoice.orderId}`}>
                  <ExternalLink className="size-3.5 mr-1.5" />
                  {strings.detail.viewOrder}
                </Link>
              </Button>
              {invoice.pdfStatus === 'READY' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleDownloadPdf}
                  loading={isDownloading}
                  loadingText={strings.detail.downloadingPdf}
                  leftIcon={<Download className="size-3.5" />}
                >
                  {strings.detail.downloadPdf}
                </Button>
              )}
              {canRetryPdf && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleRetryPdf}
                  loading={isRetryingPdf}
                  loadingText={strings.detail.retryingPdf}
                  leftIcon={<RotateCcw className="size-3.5" />}
                >
                  {strings.detail.retryPdf}
                </Button>
              )}
              {invoice.status === 'ISSUED' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setResendOpen(true)}
                  leftIcon={<Mail className="size-3.5" />}
                >
                  {strings.detail.resendEmail}
                </Button>
              )}
              {isMaster && invoice.status === 'ISSUED' && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setVoidOpen(true)}
                  leftIcon={<Ban className="size-3.5" />}
                >
                  {strings.detail.voidInvoice}
                </Button>
              )}
            </Inline>
          }
        />

        {invoice.status === 'VOID' && (
          <Alert variant="destructive" title={strings.detail.voidedBannerTitle}>
            <Text variant="caption" className="mt-1">
              {strings.detail.fields.voidReason}: {invoice.voidReason || '—'} (
              {formatDateTime(invoice.voidedAt)})
            </Text>
          </Alert>
        )}

        {invoice.pdfStatus === 'FAILED' && invoice.pdfLastError && (
          <Alert variant="warning" title={strings.detail.pdfErrorBannerTitle}>
            <Text variant="caption" className="mt-1">
              {invoice.pdfLastError}
            </Text>
          </Alert>
        )}

        <Grid cols={{ base: 1, lg: 3 }} gap={4}>
          {/* Invoice Metadata */}
          <Card variant="outline" className="p-5">
            <Stack gap={3}>
              <Text variant="body-2" weight="semibold">
                {strings.detail.overviewTitle}
              </Text>
              <DataList divided size="sm">
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.invoiceNumber}</DataListLabel>
                  <DataListValue className="font-mono">{invoice.invoiceNumber}</DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.financialYear}</DataListLabel>
                  <DataListValue>{invoice.financialYear}</DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.customerCode}</DataListLabel>
                  <DataListValue className="font-mono">{invoice.customerCode}</DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.customerEmail}</DataListLabel>
                  <DataListValue className="break-all">{invoice.customerEmail}</DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.issuedAt}</DataListLabel>
                  <DataListValue>{formatDateTime(invoice.issuedAt)}</DataListValue>
                </DataListItem>
              </DataList>
            </Stack>
          </Card>

          {/* GSTIN & Supply */}
          <Card variant="outline" className="p-5">
            <Stack gap={3}>
              <Text variant="body-2" weight="semibold">
                {strings.detail.sellerAndSupplyTitle}
              </Text>
              <DataList divided size="sm">
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.taxRegime}</DataListLabel>
                  <DataListValue>
                    {strings.taxRegime[invoice.taxRegime] ?? invoice.taxRegime}
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.sellerGstin}</DataListLabel>
                  <DataListValue className="font-mono">{invoice.sellerGstin}</DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.sellerState}</DataListLabel>
                  <DataListValue>
                    {invoice.sellerState} ({invoice.sellerStateCode})
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.placeOfSupply}</DataListLabel>
                  <DataListValue>
                    {invoice.placeOfSupplyState} ({invoice.placeOfSupplyCode})
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.pdfGeneratedAt}</DataListLabel>
                  <DataListValue>{formatDateTime(invoice.pdfGeneratedAt)}</DataListValue>
                </DataListItem>
              </DataList>
            </Stack>
          </Card>

          {/* Totals */}
          <Card variant="outline" className="p-5">
            <Stack gap={3}>
              <Text variant="body-2" weight="semibold">
                {strings.detail.totalsTitle}
              </Text>
              <DataList divided size="sm">
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.subtotalTaxable}</DataListLabel>
                  <DataListValue className="tabular-nums">
                    {formatMoney(invoice.subtotalTaxable, invoice.currency)}
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.cgst}</DataListLabel>
                  <DataListValue className="tabular-nums">
                    {formatMoney(invoice.cgstTotal, invoice.currency)}
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.sgst}</DataListLabel>
                  <DataListValue className="tabular-nums">
                    {formatMoney(invoice.sgstTotal, invoice.currency)}
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.igst}</DataListLabel>
                  <DataListValue className="tabular-nums">
                    {formatMoney(invoice.igstTotal, invoice.currency)}
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>{strings.detail.fields.shippingFee}</DataListLabel>
                  <DataListValue className="tabular-nums">
                    {formatMoney(invoice.shippingFee, invoice.currency)}
                  </DataListValue>
                </DataListItem>
                <DataListItem>
                  <DataListLabel>
                    <Text variant="body-2" weight="semibold">
                      {strings.detail.fields.grandTotal}
                    </Text>
                  </DataListLabel>
                  <DataListValue className="tabular-nums font-bold text-base">
                    {formatMoney(invoice.grandTotal, invoice.currency)}
                  </DataListValue>
                </DataListItem>
              </DataList>
            </Stack>
          </Card>
        </Grid>

        {/* Line Items */}
        <Card variant="outline" padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <Text variant="body-2" weight="semibold">
              {strings.detail.itemsTitle}
            </Text>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{strings.detail.itemsTable.item}</TableHead>
                  <TableHead>{strings.detail.itemsTable.hsn}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.qty}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.taxable}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.gst}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.cgst}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.sgst}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.igst}</TableHead>
                  <TableHead className="text-right">{strings.detail.itemsTable.total}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Stack gap={0}>
                        <Text variant="body-2" weight="medium">
                          {item.title}
                        </Text>
                        <Text variant="caption" foreground="muted">
                          {item.sku}
                        </Text>
                      </Stack>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{item.hsnCode || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(item.taxableAmount, invoice.currency)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{item.gstRate}%</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(item.cgstAmount, invoice.currency)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(item.sgstAmount, invoice.currency)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(item.igstAmount, invoice.currency)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatMoney(item.lineTotal, invoice.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Email Delivery History */}
        <Card variant="outline" padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <Text variant="body-2" weight="semibold">
              {strings.detail.deliveriesTitle}
            </Text>
          </div>
          {!invoice.emailDeliveries || invoice.emailDeliveries.length === 0 ? (
            <div className="p-6 text-center">
              <Text variant="body-2" foreground="muted">
                {strings.detail.deliveriesEmpty}
              </Text>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{strings.detail.deliveriesTable.recipient}</TableHead>
                  <TableHead>{strings.detail.deliveriesTable.status}</TableHead>
                  <TableHead>{strings.detail.deliveriesTable.attempts}</TableHead>
                  <TableHead>{strings.detail.deliveriesTable.sentAt}</TableHead>
                  <TableHead>{strings.detail.deliveriesTable.error}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.emailDeliveries.map((delivery) => (
                  <TableRow key={delivery.id}>
                    <TableCell>
                      <Inline gap={2} align="center">
                        <Text variant="body-2">{delivery.recipient}</Text>
                        {delivery.isOverride && (
                          <Badge variant="subtle" size="sm">
                            {strings.detail.deliveriesTable.override}
                          </Badge>
                        )}
                      </Inline>
                    </TableCell>
                    <TableCell>
                      <InvoiceEmailStatusBadge status={delivery.status} />
                    </TableCell>
                    <TableCell className="tabular-nums">{delivery.attempts}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(delivery.sentAt)}
                    </TableCell>
                    <TableCell className="text-xs text-destructive">
                      {delivery.lastError || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </Stack>

      {/* Resend Email Dialog */}
      <Dialog open={resendOpen} onOpenChange={setResendOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleResendEmail}>
            <DialogHeader>
              <DialogTitle>{strings.dialogs.resendTitle}</DialogTitle>
              <DialogDescription>{strings.dialogs.resendDescription}</DialogDescription>
            </DialogHeader>
            <DialogBody className="py-4">
              <Input
                id="resend-recipient"
                type="email"
                label={strings.dialogs.recipientLabel}
                placeholder={strings.dialogs.recipientPlaceholder}
                value={recipientOverride}
                onChange={(e) => setRecipientOverride(e.target.value)}
                disabled={isResending}
              />
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setResendOpen(false)}
                disabled={isResending}
              >
                {strings.dialogs.cancel}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={isResending}
                loadingText={strings.dialogs.resending}
              >
                {strings.dialogs.resendConfirm}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Void Invoice Dialog (MASTER only) */}
      <Dialog open={voidOpen} onOpenChange={setVoidOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleVoidInvoice}>
            <DialogHeader>
              <DialogTitle>{strings.dialogs.voidTitle}</DialogTitle>
              <DialogDescription>{strings.dialogs.voidDescription}</DialogDescription>
            </DialogHeader>
            <DialogBody className="py-4">
              <Textarea
                id="void-reason"
                label={strings.dialogs.voidReasonLabel}
                placeholder={strings.dialogs.voidReasonPlaceholder}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                disabled={isVoiding}
                rows={3}
                required
              />
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVoidOpen(false)}
                disabled={isVoiding}
              >
                {strings.dialogs.cancel}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                loading={isVoiding}
                loadingText={strings.dialogs.voiding}
                disabled={isVoiding || voidReason.trim().length < 5}
              >
                {strings.dialogs.voidConfirm}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
