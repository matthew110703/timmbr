import React from 'react';
import Link from 'next/link';
import { Alert, Button, Card, Stack } from '@timmbr/ui';
import { ArrowLeft } from 'lucide-react';
import { invoiceApi } from '../api';
import { InvoiceDetailView } from '../components/InvoiceDetailView';
import { strings } from '../strings';
import type { InvoiceDetail } from '../types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  try {
    const invoice = await invoiceApi.getInvoiceById(invoiceId);
    return {
      title: strings.metadata.detailTitle(invoice.invoiceNumber),
      description: strings.metadata.description,
    };
  } catch {
    return {
      title: strings.metadata.title,
      description: strings.metadata.description,
    };
  }
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  const { invoiceId } = await params;

  let invoice: InvoiceDetail | null = null;
  let errorMessage: string = strings.error.title;

  try {
    invoice = await invoiceApi.getInvoiceById(invoiceId);
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : strings.error.title;
  }

  if (!invoice) {
    return (
      <Card variant="outline" className="p-6 max-w-xl mx-auto mt-8">
        <Stack gap={4}>
          <Alert variant="destructive" title={strings.error.title}>
            {errorMessage}
          </Alert>
          <div>
            <Button asChild variant="outline" size="sm">
              <Link href="/invoices">
                <ArrowLeft className="size-3.5 mr-1.5" />
                {strings.detail.backToInvoices}
              </Link>
            </Button>
          </div>
        </Stack>
      </Card>
    );
  }

  return <InvoiceDetailView initialInvoice={invoice} />;
}
