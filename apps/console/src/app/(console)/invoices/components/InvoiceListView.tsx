'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  Inline,
  Input,
  Select,
  TablePagination,
} from '@timmbr/ui';
import { useDebounce } from '@timmbr/hooks';
import { FileText, Search, X } from 'lucide-react';
import { PageHeader } from '@/components';
import type { PaginatedResult } from '@/types/api';
import { createInvoiceColumns } from '../columns';
import {
  invoiceListHref,
  isInvoiceFiltered,
  PAGE_SIZES,
  type InvoiceQuery,
} from '../lib/invoiceQuery';
import { strings } from '../strings';
import type { AdminInvoiceListItem, InvoicePdfStatus, InvoiceStatus } from '../types';

export interface InvoiceListViewProps {
  query: InvoiceQuery;
  invoices: AdminInvoiceListItem[];
  meta: PaginatedResult<AdminInvoiceListItem>['meta'];
}

export const InvoiceListView: React.FC<InvoiceListViewProps> = ({ query, invoices, meta }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(query.search);
  const [fy, setFy] = useState(query.financialYear);
  const debouncedSearch = useDebounce(search, 300);
  const debouncedFy = useDebounce(fy, 300);

  const navigate = (patch: Partial<InvoiceQuery>, keepPage = false) =>
    startTransition(() => {
      router.replace(
        invoiceListHref({
          ...query,
          ...(keepPage ? {} : { page: 1 }),
          ...patch,
        }),
        { scroll: false },
      );
    });

  useEffect(() => {
    if (debouncedSearch.trim() !== query.search) {
      navigate({ search: debouncedSearch.trim() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    if (debouncedFy.trim() !== query.financialYear) {
      navigate({ financialYear: debouncedFy.trim() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedFy]);

  const columns = useMemo(() => createInvoiceColumns(), []);
  const filtered = isInvoiceFiltered(query);

  const clearFilters = () => {
    setSearch('');
    setFy('');
    navigate({
      search: '',
      financialYear: '',
      status: undefined,
      pdfStatus: undefined,
    });
  };

  const statusOptions = [
    { value: 'all', label: strings.toolbar.statusAll },
    { value: 'ISSUED', label: strings.status.ISSUED },
    { value: 'VOID', label: strings.status.VOID },
  ];

  const pdfStatusOptions = [
    { value: 'all', label: strings.toolbar.pdfStatusAll },
    { value: 'READY', label: strings.pdfStatus.READY },
    { value: 'PENDING', label: strings.pdfStatus.PENDING },
    { value: 'PROCESSING', label: strings.pdfStatus.PROCESSING },
    { value: 'FAILED', label: strings.pdfStatus.FAILED },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="shrink-0">
        <PageHeader title={strings.header.title} description={strings.header.subtitle} />
      </div>

      <Inline gap={2} align="center" wrap className="shrink-0">
        <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:max-w-sm">
          <Input
            aria-label={strings.toolbar.searchPlaceholder}
            placeholder={strings.toolbar.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAdornment={<Search className="size-4 text-muted-foreground" aria-hidden />}
            rightAdornment={
              search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
                >
                  <X className="size-4" />
                </button>
              ) : undefined
            }
          />
        </div>

        <Select
          aria-label="Invoice status"
          containerClassName="w-40 shrink-0"
          options={statusOptions}
          value={query.status ?? 'all'}
          onValueChange={(v) =>
            navigate({
              status: v === 'all' ? undefined : (v as InvoiceStatus),
            })
          }
        />

        <Select
          aria-label="PDF status"
          containerClassName="w-44 shrink-0"
          options={pdfStatusOptions}
          value={query.pdfStatus ?? 'all'}
          onValueChange={(v) =>
            navigate({
              pdfStatus: v === 'all' ? undefined : (v as InvoicePdfStatus),
            })
          }
        />

        <div className="w-36 shrink-0">
          <Input
            aria-label="Financial year"
            placeholder={strings.toolbar.fyPlaceholder}
            value={fy}
            onChange={(e) => setFy(e.target.value)}
          />
        </div>

        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            leftIcon={<X className="size-4" aria-hidden />}
          >
            {strings.toolbar.clearFilters}
          </Button>
        )}
      </Inline>

      {invoices.length === 0 && !isPending ? (
        <Card
          variant="subtle"
          className="flex-1 min-h-[260px] flex items-center justify-center border border-dashed border-border rounded-2xl bg-card"
        >
          <EmptyState
            fullWidth
            icon={<FileText className="size-8 text-primary" aria-hidden />}
            title={strings.table.emptyTitle}
            description={filtered ? strings.table.emptyFiltered : strings.table.empty}
            action={
              filtered ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  leftIcon={<X className="size-4" aria-hidden />}
                >
                  {strings.toolbar.clearFilters}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
          <DataTable
            data={invoices}
            columns={columns}
            getRowId={(row) => row.id}
            isLoading={isPending}
            stickyHeader
            containerClassName="flex-1 min-h-0 h-full overflow-auto border-0 rounded-none [&_tbody_tr]:transition-colors [&_tbody_tr]:hover:bg-muted/40"
            onRowClick={(row) => router.push(`/invoices/${row.original.id}`)}
            emptyMessage={
              <div className="p-8 text-center text-muted-foreground">
                {strings.table.emptyFiltered}
              </div>
            }
          />
          <TablePagination
            className="shrink-0 bg-card border-t border-border"
            page={meta.page}
            totalPages={meta.totalPages}
            totalItems={meta.total}
            pageSize={query.limit}
            pageSizeOptions={[...PAGE_SIZES]}
            onPageChange={(page) => navigate({ page }, true)}
            onPageSizeChange={(limit) => navigate({ limit })}
          />
        </div>
      )}
    </div>
  );
};
