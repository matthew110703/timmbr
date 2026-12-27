'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Inline,
  Input,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TablePagination,
  TableRow,
  Text,
  toast,
  type ColumnDef,
} from '@timmbr/ui';
import { ArrowUpDown, History, Package, ShieldCheck, ShoppingCart } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { formatDateTime } from '@/app/(console)/orders/lib/formatMoney';
import { productApi } from '../api';
import { strings } from '../strings';
import { useProductWorkspace } from './ProductWorkspaceContext';
import type {
  InventoryRecord,
  InventoryTransaction,
  InventoryTransactionType,
  ProductVariant,
} from '../types';

type InventoryRow = ProductVariant & {
  inventory?: InventoryRecord;
  draftQty?: number;
};

const ADJUST_TYPES: { value: InventoryTransactionType; label: string }[] = [
  { value: 'ADJUSTMENT', label: 'Adjustment' },
  { value: 'RECEIPT', label: 'Receipt (Restock)' },
  { value: 'RETURN', label: 'Return' },
  { value: 'DAMAGE', label: 'Damage' },
  { value: 'LOSS', label: 'Loss' },
  { value: 'TRANSFER_IN', label: 'Transfer In' },
  { value: 'TRANSFER_OUT', label: 'Transfer Out' },
];

const ALL_TX_TYPES: { value: string; label: string }[] = [
  { value: 'ALL', label: strings.workspace.inventory.ledgerFilterAll },
  ...ADJUST_TYPES,
  { value: 'SALE', label: 'Sale' },
];

export const InventoryTab: React.FC = () => {
  const { productId, setVariants, setTabDirty, registerSaveHandler } = useProductWorkspace();

  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());

  // Adjust Stock dialog state
  const [adjustTarget, setAdjustTarget] = useState<InventoryRow | null>(null);
  const [deltaInput, setDeltaInput] = useState<string>('0');
  const [adjustType, setAdjustType] = useState<InventoryTransactionType>('ADJUSTMENT');
  const [adjustReason, setAdjustReason] = useState('');
  const [refType, setRefType] = useState('');
  const [refId, setRefId] = useState('');
  const [isAdjusting, setIsAdjusting] = useState(false);

  // Stock Ledger dialog state
  const [ledgerTarget, setLedgerTarget] = useState<InventoryRow | null>(null);
  const [txItems, setTxItems] = useState<InventoryTransaction[]>([]);
  const [txPage, setTxPage] = useState(1);
  const [txTotalPages, setTxTotalPages] = useState(1);
  const [txTotal, setTxTotal] = useState(0);
  const [txTypeFilter, setTxTypeFilter] = useState<string>('ALL');
  const [txLoading, setTxLoading] = useState(false);

  useEffect(() => {
    if (!productId) return;
    const load = async () => {
      try {
        const list = await productApi.getVariants(productId);
        setVariants(list);

        const withInv: InventoryRow[] = await Promise.all(
          list.map(async (v) => {
            try {
              const inv = await productApi.getInventory(v.id);
              return { ...v, inventory: inv, draftQty: inv.quantity ?? 0 };
            } catch {
              return { ...v, draftQty: 0 };
            }
          }),
        );
        setRows(withInv);
      } catch {
        // Handled gracefully
      }
    };
    load();
  }, [productId, setVariants]);

  useEffect(() => {
    setTabDirty('inventory', dirtyIds.size > 0);
  }, [dirtyIds, setTabDirty]);

  const updateQty = (variantId: string, val: string) => {
    const parsed = parseInt(val, 10);
    const qty = isNaN(parsed) ? 0 : Math.max(0, parsed);
    setRows((prev) => prev.map((r) => (r.id === variantId ? { ...r, draftQty: qty } : r)));
    setDirtyIds((prev) => new Set(prev).add(variantId));
  };

  const saveInventory = useCallback(async (): Promise<boolean> => {
    try {
      for (const id of Array.from(dirtyIds)) {
        const row = rows.find((r) => r.id === id);
        if (!row || row.draftQty === undefined) continue;
        await productApi.updateInventory(id, {
          quantity: row.draftQty,
          reason: strings.workspace.inventory.reasonDefault,
        });
      }
      setDirtyIds(new Set());
      setTabDirty('inventory', false);
      toast.success(strings.toasts.inventorySaved);
      return true;
    } catch {
      toast.error(strings.toasts.error);
      return false;
    }
  }, [dirtyIds, rows, setTabDirty]);

  useEffect(() => {
    registerSaveHandler('inventory', saveInventory);
  }, [registerSaveHandler, saveInventory]);

  const openAdjust = (row: InventoryRow) => {
    setAdjustTarget(row);
    setDeltaInput('');
    setAdjustType('ADJUSTMENT');
    setAdjustReason('');
    setRefType('');
    setRefId('');
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const delta = parseInt(deltaInput, 10);
    if (!Number.isInteger(delta) || delta === 0) return;

    setIsAdjusting(true);
    try {
      const updated = await productApi.adjustInventory(adjustTarget.id, {
        delta,
        type: adjustType,
        reason: adjustReason.trim() || undefined,
        referenceType: refType.trim() || undefined,
        referenceId: refId.trim() || undefined,
      });

      setRows((prev) =>
        prev.map((r) =>
          r.id === adjustTarget.id ? { ...r, inventory: updated, draftQty: updated.quantity } : r,
        ),
      );
      setDirtyIds((prev) => {
        const next = new Set(prev);
        next.delete(adjustTarget.id);
        return next;
      });
      toast.success(strings.workspace.inventory.adjustSuccess);
      setAdjustTarget(null);
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.error;
      toast.error(msg);
    } finally {
      setIsAdjusting(false);
    }
  };

  const loadTransactions = useCallback(async (variantId: string, page: number, type: string) => {
    setTxLoading(true);
    try {
      const res = await productApi.getInventoryTransactions(variantId, {
        page,
        limit: 10,
        type: type !== 'ALL' ? (type as InventoryTransactionType) : undefined,
      });
      setTxItems(res.data);
      setTxPage(res.meta.page);
      setTxTotalPages(res.meta.totalPages);
      setTxTotal(res.meta.total);
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.error;
      toast.error(msg);
    } finally {
      setTxLoading(false);
    }
  }, []);

  const openLedger = (row: InventoryRow) => {
    setLedgerTarget(row);
    setTxTypeFilter('ALL');
    void loadTransactions(row.id, 1, 'ALL');
  };

  const stats = useMemo(() => {
    const totalOnHand = rows.reduce((acc, r) => acc + (r.draftQty ?? 0), 0);
    const totalReserved = rows.reduce((acc, r) => acc + (r.inventory?.reservedQuantity ?? 0), 0);
    const totalAvailable = rows.reduce(
      (acc, r) => acc + Math.max(0, (r.draftQty ?? 0) - (r.inventory?.reservedQuantity ?? 0)),
      0,
    );
    return { totalOnHand, totalReserved, totalAvailable };
  }, [rows]);

  const columns = useMemo<ColumnDef<InventoryRow>[]>(
    () => [
      {
        accessorKey: 'sku',
        header: strings.workspace.inventory.sku,
        cell: ({ row }) => (
          <Inline gap={2} align="center">
            <span className="font-mono text-xs uppercase font-medium">{row.original.sku}</span>
            {row.original.isDefault && (
              <Badge variant="subtle" size="sm">
                Default
              </Badge>
            )}
          </Inline>
        ),
      },
      {
        id: 'quantity',
        header: 'On Hand Quantity',
        cell: ({ row }) => (
          <Input
            size="sm"
            type="number"
            min={0}
            value={row.original.draftQty ?? 0}
            onChange={(e) => updateQty(row.original.id, e.target.value)}
            className="w-32"
          />
        ),
      },
      {
        id: 'reserved',
        header: strings.workspace.inventory.reserved,
        cell: ({ row }) => (
          <span className="text-xs font-mono text-muted-foreground">
            {row.original.inventory?.reservedQuantity ?? 0} units
          </span>
        ),
      },
      {
        id: 'available',
        header: strings.workspace.inventory.available,
        cell: ({ row }) => {
          const avail =
            (row.original.draftQty ?? 0) - (row.original.inventory?.reservedQuantity ?? 0);
          return (
            <span
              className={`text-xs font-mono font-medium ${
                avail <= 0 ? 'text-destructive' : 'text-success'
              }`}
            >
              {Math.max(0, avail)} units
            </span>
          );
        },
      },
      {
        id: 'actions',
        header: () => <div className="text-right">{strings.workspace.inventory.actions}</div>,
        cell: ({ row }) => (
          <Inline gap={2} justify="end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ArrowUpDown className="size-3.5" />}
              onClick={() => openAdjust(row.original)}
            >
              {strings.workspace.inventory.adjust}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<History className="size-3.5" />}
              onClick={() => openLedger(row.original)}
            >
              {strings.workspace.inventory.ledger}
            </Button>
          </Inline>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  if (!productId) return null;

  const parsedDelta = parseInt(deltaInput, 10);
  const isDeltaValid = Number.isInteger(parsedDelta) && parsedDelta !== 0;

  return (
    <Card variant="subtle" className="p-5">
      <Stack gap={5}>
        <div>
          <Text variant="subtitle-1" className="font-semibold text-foreground">
            Inventory & Stock Allocation
          </Text>
          <Text variant="caption" foreground="muted">
            Manage physical stock on hand, delta adjustments, and transaction ledgers per variant.
          </Text>
        </div>

        {/* Metrics Row */}
        {rows.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card variant="subtle" className="p-3.5 border border-border">
              <Inline gap={2.5} align="center">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Package className="size-4" />
                </div>
                <div>
                  <Text variant="caption" foreground="muted">
                    Total on Hand
                  </Text>
                  <Text variant="body-1" className="font-bold font-mono">
                    {stats.totalOnHand}
                  </Text>
                </div>
              </Inline>
            </Card>

            <Card variant="subtle" className="p-3.5 border border-border">
              <Inline gap={2.5} align="center">
                <div className="p-2 rounded-lg bg-warning/10 text-warning">
                  <ShoppingCart className="size-4" />
                </div>
                <div>
                  <Text variant="caption" foreground="muted">
                    Reserved in Orders
                  </Text>
                  <Text variant="body-1" className="font-bold font-mono">
                    {stats.totalReserved}
                  </Text>
                </div>
              </Inline>
            </Card>

            <Card variant="subtle" className="p-3.5 border border-border">
              <Inline gap={2.5} align="center">
                <div className="p-2 rounded-lg bg-success/10 text-success">
                  <ShieldCheck className="size-4" />
                </div>
                <div>
                  <Text variant="caption" foreground="muted">
                    Available to Sell
                  </Text>
                  <Text variant="body-1" className="font-bold font-mono">
                    {stats.totalAvailable}
                  </Text>
                </div>
              </Inline>
            </Card>
          </div>
        )}

        {rows.length === 0 ? (
          <Card variant="subtle" className="p-8 text-center border-dashed">
            <Text variant="caption" foreground="muted">
              {strings.workspace.inventory.empty}
            </Text>
          </Card>
        ) : (
          <DataTable
            size="sm"
            data={rows}
            columns={columns}
            stickyHeader
            containerClassName="max-h-[min(480px,55vh)] rounded-lg border border-border"
          />
        )}
      </Stack>

      {/* Adjust Stock Dialog */}
      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => {
          if (!open) setAdjustTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleAdjustSubmit}>
            <DialogHeader>
              <DialogTitle>
                {adjustTarget ? strings.workspace.inventory.adjustTitle(adjustTarget.sku) : ''}
              </DialogTitle>
              <DialogDescription>{strings.workspace.inventory.adjustDescription}</DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-4 py-4">
              <FormField label={strings.workspace.inventory.deltaLabel}>
                <Input
                  type="number"
                  step={1}
                  placeholder="e.g. 10 or -2"
                  value={deltaInput}
                  onChange={(e) => setDeltaInput(e.target.value)}
                  disabled={isAdjusting}
                  required
                />
              </FormField>

              <FormField label={strings.workspace.inventory.typeLabel}>
                <Select
                  options={ADJUST_TYPES}
                  value={adjustType}
                  onValueChange={(v) => setAdjustType(v as InventoryTransactionType)}
                />
              </FormField>

              <FormField label={strings.workspace.inventory.reasonLabel}>
                <Input
                  placeholder={strings.workspace.inventory.reasonPlaceholder}
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  maxLength={50}
                  disabled={isAdjusting}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label={strings.workspace.inventory.referenceTypeLabel}>
                  <Input
                    placeholder="e.g. PO"
                    value={refType}
                    onChange={(e) => setRefType(e.target.value)}
                    maxLength={20}
                    disabled={isAdjusting}
                  />
                </FormField>
                <FormField label={strings.workspace.inventory.referenceIdLabel}>
                  <Input
                    placeholder="e.g. PO-1042"
                    value={refId}
                    onChange={(e) => setRefId(e.target.value)}
                    maxLength={20}
                    disabled={isAdjusting}
                  />
                </FormField>
              </div>
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustTarget(null)}
                disabled={isAdjusting}
              >
                {strings.workspace.cancel}
              </Button>
              <Button
                type="submit"
                loading={isAdjusting}
                loadingText={strings.workspace.inventory.adjusting}
                disabled={
                  isAdjusting ||
                  !isDeltaValid ||
                  (adjustReason.trim().length > 0 && adjustReason.trim().length < 3)
                }
              >
                {strings.workspace.inventory.adjustConfirm}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Stock Ledger Dialog */}
      <Dialog
        open={Boolean(ledgerTarget)}
        onOpenChange={(open) => {
          if (!open) setLedgerTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {ledgerTarget ? strings.workspace.inventory.ledgerTitle(ledgerTarget.sku) : ''}
            </DialogTitle>
            <DialogDescription>{strings.workspace.inventory.ledgerDescription}</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex-1 min-h-0 overflow-y-auto space-y-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <Select
                containerClassName="w-48"
                options={ALL_TX_TYPES}
                value={txTypeFilter}
                onValueChange={(nextType) => {
                  setTxTypeFilter(nextType);
                  if (ledgerTarget) {
                    void loadTransactions(ledgerTarget.id, 1, nextType);
                  }
                }}
              />
              <Text variant="caption" foreground="muted">
                {txTotal} entries
              </Text>
            </div>

            {txLoading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Loading transactions...
              </div>
            ) : txItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
                {strings.workspace.inventory.ledgerEmpty}
              </div>
            ) : (
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Delta</TableHead>
                      <TableHead className="text-right">Before → After</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {txItems.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <Badge variant="subtle" size="sm">
                            {tx.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold">
                          <span className={tx.quantity >= 0 ? 'text-success' : 'text-destructive'}>
                            {tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {tx.quantityBefore} → {tx.quantityAfter}
                        </TableCell>
                        <TableCell className="text-xs">{tx.reason || '—'}</TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {tx.referenceType || tx.referenceId
                            ? `${tx.referenceType ?? ''}${tx.referenceId ? `:${tx.referenceId}` : ''}`
                            : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateTime(tx.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {txTotalPages > 1 && ledgerTarget && (
              <TablePagination
                page={txPage}
                totalPages={txTotalPages}
                totalItems={txTotal}
                pageSize={10}
                pageSizeOptions={[10]}
                onPageChange={(nextPage) =>
                  void loadTransactions(ledgerTarget.id, nextPage, txTypeFilter)
                }
                onPageSizeChange={() => {}}
              />
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLedgerTarget(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
