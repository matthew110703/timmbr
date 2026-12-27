import React from 'react';
import { safeApiCall } from '@timmbr/utils';
import { invoiceApi } from './api';
import { InvoiceListView } from './components/InvoiceListView';
import { parseInvoiceQuery, toInvoiceApiParams } from './lib/invoiceQuery';
import { strings } from './strings';

export const metadata = {
  title: strings.metadata.title,
  description: strings.metadata.description,
};

interface InvoicesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function InvoicesPage({ searchParams }: InvoicesPageProps) {
  const query = parseInvoiceQuery(await searchParams);
  const params = toInvoiceApiParams(query);

  const list = await safeApiCall(
    () => invoiceApi.getInvoices(params),
    {
      data: [],
      meta: {
        page: 1,
        limit: query.limit,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    },
    '[InvoicesPage]',
  );

  return <InvoiceListView query={query} invoices={list.data} meta={list.meta} />;
}
