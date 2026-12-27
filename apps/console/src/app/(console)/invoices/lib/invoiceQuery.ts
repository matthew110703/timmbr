import type { GetInvoicesParams, InvoicePdfStatus, InvoiceStatus } from '../types';

export const PAGE_SIZES = [10, 20, 50] as const;

export interface InvoiceQuery {
  page: number;
  limit: number;
  status?: InvoiceStatus;
  pdfStatus?: InvoicePdfStatus;
  financialYear: string;
  search: string;
}

const VALID_STATUSES = new Set<InvoiceStatus>(['ISSUED', 'VOID']);
const VALID_PDF_STATUSES = new Set<InvoicePdfStatus>(['PENDING', 'PROCESSING', 'READY', 'FAILED']);

function firstStr(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export function parseInvoiceQuery(
  raw: Record<string, string | string[] | undefined>,
): InvoiceQuery {
  const pageRaw = Number(firstStr(raw.page));
  const limitRaw = Number(firstStr(raw.limit));
  const statusRaw = firstStr(raw.status) as InvoiceStatus | undefined;
  const pdfStatusRaw = firstStr(raw.pdfStatus) as InvoicePdfStatus | undefined;

  return {
    page: Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1,
    limit: PAGE_SIZES.includes(limitRaw as (typeof PAGE_SIZES)[number]) ? limitRaw : 20,
    status: statusRaw && VALID_STATUSES.has(statusRaw) ? statusRaw : undefined,
    pdfStatus: pdfStatusRaw && VALID_PDF_STATUSES.has(pdfStatusRaw) ? pdfStatusRaw : undefined,
    financialYear: (firstStr(raw.financialYear) ?? '').trim(),
    search: (firstStr(raw.search) ?? '').trim(),
  };
}

export function toInvoiceApiParams(query: InvoiceQuery): GetInvoicesParams {
  return {
    page: query.page,
    limit: query.limit,
    status: query.status,
    pdfStatus: query.pdfStatus,
    financialYear: query.financialYear || undefined,
    search: query.search || undefined,
  };
}

export function invoiceListHref(query: InvoiceQuery): string {
  const params = new URLSearchParams();
  if (query.page > 1) params.set('page', String(query.page));
  if (query.limit !== 20) params.set('limit', String(query.limit));
  if (query.status) params.set('status', query.status);
  if (query.pdfStatus) params.set('pdfStatus', query.pdfStatus);
  if (query.financialYear) params.set('financialYear', query.financialYear);
  if (query.search) params.set('search', query.search);
  const qs = params.toString();
  return qs ? `/invoices?${qs}` : '/invoices';
}

export function isInvoiceFiltered(query: InvoiceQuery): boolean {
  return Boolean(query.status || query.pdfStatus || query.financialYear || query.search);
}
