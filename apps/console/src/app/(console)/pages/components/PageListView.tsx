'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Inline,
  Stack,
  Text,
  toast,
  type ColumnDef,
} from '@timmbr/ui';
import { FileCode2, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components';
import { ApiError } from '@/lib/api';
import { formatDateTime } from '@/app/(console)/orders/lib/formatMoney';
import { pageApi } from '../api';
import { strings } from '../strings';
import type { CmsPageListItem } from '../types';

export interface PageListViewProps {
  initialPages: CmsPageListItem[];
}

export const PageListView: React.FC<PageListViewProps> = ({ initialPages }) => {
  const router = useRouter();
  const [pages, setPages] = useState<CmsPageListItem[]>(initialPages);
  const [deleteTarget, setDeleteTarget] = useState<CmsPageListItem | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await pageApi.deletePage(deleteTarget.slug);
      setPages((prev) => prev.filter((p) => p.slug !== deleteTarget.slug));
      toast.success(strings.toasts.deleteSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.error;
      toast.error(msg);
      throw err;
    }
  };

  const columns = useMemo<ColumnDef<CmsPageListItem>[]>(
    () => [
      {
        accessorKey: 'title',
        header: strings.table.title,
        cell: ({ row }) => (
          <Stack gap={0}>
            <Text variant="body-2" weight="semibold">
              {row.original.title}
            </Text>
            {row.original.description && (
              <Text variant="caption" foreground="muted" className="truncate max-w-md">
                {row.original.description}
              </Text>
            )}
          </Stack>
        ),
      },
      {
        accessorKey: 'slug',
        header: strings.table.slug,
        cell: ({ row }) => (
          <Text variant="caption" className="font-mono text-muted-foreground">
            /{row.original.slug}
          </Text>
        ),
      },
      {
        accessorKey: 'isActive',
        header: strings.table.status,
        cell: ({ row }) => (
          <Badge variant={row.original.isActive ? 'success' : 'subtle'} size="sm" dot>
            {row.original.isActive ? strings.table.active : strings.table.inactive}
          </Badge>
        ),
      },
      {
        accessorKey: 'sectionCount',
        header: strings.table.sections,
        cell: ({ row }) => (
          <span className="tabular-nums text-sm">{row.original.sectionCount}</span>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: strings.table.updatedAt,
        cell: ({ row }) => (
          <Text variant="caption" foreground="muted">
            {formatDateTime(row.original.updatedAt)}
          </Text>
        ),
      },
      {
        id: 'actions',
        header: () => <div className="text-right">{strings.table.actions}</div>,
        cell: ({ row }) => (
          <Inline justify="end" onClick={(e) => e.stopPropagation()}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Delete ${row.original.title}`}
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </Inline>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="shrink-0">
        <PageHeader
          title={strings.header.title}
          description={strings.header.subtitle}
          action={
            <Button asChild variant="primary" size="sm">
              <Link href="/pages/new">
                <Plus className="size-4 mr-1.5" />
                {strings.header.newPage}
              </Link>
            </Button>
          }
        />
      </div>

      {pages.length === 0 ? (
        <Card
          variant="subtle"
          className="flex-1 min-h-[260px] flex items-center justify-center border border-dashed border-border rounded-2xl bg-card"
        >
          <EmptyState
            fullWidth
            icon={<FileCode2 className="size-8 text-primary" aria-hidden />}
            title={strings.table.emptyTitle}
            description={strings.table.empty}
            action={
              <Button asChild variant="primary" size="sm">
                <Link href="/pages/new">
                  <Plus className="size-4 mr-1.5" />
                  {strings.header.newPage}
                </Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
          <DataTable
            data={pages}
            columns={columns}
            getRowId={(row) => row.id}
            stickyHeader
            containerClassName="flex-1 min-h-0 h-full overflow-auto border-0 rounded-none [&_tbody_tr]:transition-colors [&_tbody_tr]:hover:bg-muted/40"
            onRowClick={(row) => router.push(`/pages/${encodeURIComponent(row.original.slug)}`)}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        tone="destructive"
        icon={<Trash2 className="size-5" />}
        title={strings.delete.title}
        description={
          deleteTarget ? strings.delete.description(deleteTarget.title, deleteTarget.slug) : ''
        }
        confirmLabel={strings.delete.confirm}
        cancelLabel={strings.delete.cancel}
        onConfirm={handleDelete}
      />
    </div>
  );
};
