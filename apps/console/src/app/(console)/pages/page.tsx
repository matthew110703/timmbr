import React from 'react';
import { safeApiCall } from '@timmbr/utils';
import { pageApi } from './api';
import { PageListView } from './components/PageListView';
import { strings } from './strings';

export const metadata = {
  title: strings.metadata.title,
  description: strings.metadata.description,
};

export const dynamic = 'force-dynamic';

export default async function PagesListPage() {
  const pages = await safeApiCall(() => pageApi.listPages(), [], '[PagesListPage]');

  return <PageListView initialPages={pages} />;
}
