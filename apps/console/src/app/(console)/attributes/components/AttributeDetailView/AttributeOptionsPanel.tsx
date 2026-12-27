'use client';

import React, { useState } from 'react';
import {
  FormField,
  Input,
  Button,
  Stack,
  Grid,
  Alert,
  Badge,
  Text,
  Divider,
  Inline,
  Tooltip,
} from '@timmbr/ui';
import { Check, Palette, Pencil, Plus, Trash2, X } from 'lucide-react';
import { generateSlug } from '@/lib/utils/slug';
import { strings } from '../../strings';
import { useAttributeOptions } from '../../hooks/useAttributeOptions';

interface AttributeOptionsPanelProps {
  definitionId: string;
  isFilterable: boolean;
  displayType: string;
  onSuccess?: () => void;
  readOnly?: boolean;
}

export const AttributeOptionsPanel: React.FC<AttributeOptionsPanelProps> = ({
  definitionId,
  isFilterable,
  displayType,
  onSuccess,
  readOnly = false,
}) => {
  const {
    options,
    isLoadingOptions,
    optionError,
    newOptionLabel,
    setNewOptionLabel,
    newOptionSlug,
    setNewOptionSlug,
    newOptionSwatch,
    setNewOptionSwatch,
    isAddingOption,
    handleAddOption,
    handleUpdateOption,
    handleDeleteOption,
  } = useAttributeOptions(definitionId, true, true, displayType, onSuccess);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editSwatch, setEditSwatch] = useState('');
  const [editOrder, setEditOrder] = useState('0');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const startEdit = (opt: (typeof options)[number]) => {
    setEditingId(opt.id);
    setEditLabel(opt.label);
    setEditSwatch(opt.swatchHex ?? '');
    setEditOrder(String(opt.sortOrder ?? 0));
  };

  const saveEdit = async (optionId: string) => {
    const trimmed = editLabel.trim();
    if (!trimmed) return;
    setIsSavingEdit(true);
    const ok = await handleUpdateOption(optionId, {
      label: trimmed,
      swatchHex: displayType === 'SWATCH' ? editSwatch.trim() || null : undefined,
      sortOrder: Number.isFinite(Number(editOrder)) ? Number(editOrder) : 0,
    });
    setIsSavingEdit(false);
    if (ok) setEditingId(null);
  };

  return (
    <div className="space-y-4 pt-4 border-t border-border">
      <Inline justify="between" align="center">
        <Stack gap={0.5}>
          <Text variant="body-1" className="font-semibold text-foreground">
            {strings.options.title}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {isFilterable ? strings.options.helperFilterable : strings.options.helperNonFilterable}
          </Text>
        </Stack>
        <Badge variant="subtle" size="sm">
          {strings.options.optionsCount(options.length)}
        </Badge>
      </Inline>

      {isFilterable && options.length === 0 && !isLoadingOptions && (
        <Alert variant="warning">{strings.options.warningNoOptions}</Alert>
      )}

      {optionError && (
        <Alert variant="destructive" title={strings.options.optionsErrorTitle}>
          {optionError}
        </Alert>
      )}

      {/* Add New Option Form */}
      <form
        onSubmit={handleAddOption}
        className="p-3.5 bg-card border border-border rounded-lg space-y-3"
      >
        <Text
          variant="caption"
          className="font-semibold text-foreground uppercase tracking-wider text-[11px]"
        >
          {strings.options.addSectionTitle}
        </Text>

        <Grid cols={{ base: 1, sm: 2 }} gap={2.5}>
          <FormField label={strings.options.labelLabel} required>
            <Input
              placeholder={strings.options.labelPlaceholder}
              value={newOptionLabel}
              onChange={(e) => {
                const val = e.target.value;
                setNewOptionLabel(val);
                if (newOptionSlug === '' || newOptionSlug === generateSlug(newOptionLabel)) {
                  setNewOptionSlug(generateSlug(val));
                }
              }}
              disabled={isAddingOption || readOnly}
            />
          </FormField>

          <FormField label={strings.options.slugLabel} helperText={strings.options.slugHelper}>
            <Input
              placeholder={strings.options.slugPlaceholder}
              value={newOptionSlug}
              onChange={(e) => setNewOptionSlug(e.target.value.toLowerCase())}
              disabled={isAddingOption || readOnly}
            />
          </FormField>
        </Grid>

        {displayType === 'SWATCH' && (
          <FormField label={strings.options.swatchLabel} helperText={strings.options.swatchHelper}>
            <Inline gap={2} align="center">
              <div className="flex-1">
                <Input
                  placeholder={strings.options.hexPlaceholder}
                  value={newOptionSwatch}
                  onChange={(e) => setNewOptionSwatch(e.target.value)}
                  disabled={isAddingOption || readOnly}
                  leftAdornment={<Palette className="size-3.5" />}
                />
              </div>
              {newOptionSwatch && /^#[0-9a-fA-F]{6}$/.test(newOptionSwatch) && (
                <span
                  className="size-7 rounded-full border border-border shrink-0"
                  style={{ backgroundColor: newOptionSwatch }}
                  title={newOptionSwatch}
                />
              )}
            </Inline>
          </FormField>
        )}

        {readOnly ? (
          <Tooltip content={strings.permissions.editAttributeRequired}>
            <span className="inline-flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled
                leftIcon={<Plus className="size-3.5" />}
              >
                {strings.options.addOption}
              </Button>
            </span>
          </Tooltip>
        ) : (
          <Button
            type="submit"
            variant="outline"
            size="sm"
            loading={isAddingOption}
            leftIcon={<Plus className="size-3.5" />}
          >
            {strings.options.addOption}
          </Button>
        )}
      </form>

      {/* Existing Options List */}
      <div className="space-y-1.5">
        {isLoadingOptions ? (
          <div className="p-4 text-center text-body-3 text-muted-foreground">
            {strings.options.loadingOptions}
          </div>
        ) : options.length === 0 ? (
          <div className="p-4 text-center text-body-3 text-muted-foreground border border-dashed border-border rounded-lg">
            {strings.options.noOptions}
          </div>
        ) : (
          options.map((opt) =>
            editingId === opt.id ? (
              <div
                key={opt.id}
                className="flex flex-wrap items-center gap-2 px-3 py-2 bg-card border border-primary/40 rounded-md text-sm"
              >
                <Input
                  size="sm"
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  placeholder={strings.options.labelPlaceholder}
                  disabled={isSavingEdit}
                  className="flex-1 min-w-[120px]"
                />
                {displayType === 'SWATCH' && (
                  <Input
                    size="sm"
                    value={editSwatch}
                    onChange={(e) => setEditSwatch(e.target.value)}
                    placeholder={strings.options.hexPlaceholder}
                    disabled={isSavingEdit}
                    className="w-28 font-mono"
                  />
                )}
                <Input
                  size="sm"
                  type="number"
                  value={editOrder}
                  onChange={(e) => setEditOrder(e.target.value)}
                  disabled={isSavingEdit}
                  className="w-20"
                  aria-label="Sort Order"
                />
                <Inline gap={1}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isSavingEdit || !editLabel.trim()}
                    onClick={() => void saveEdit(opt.id)}
                    aria-label={strings.options.saveOption}
                  >
                    <Check className="size-3.5 text-success" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isSavingEdit}
                    onClick={() => setEditingId(null)}
                    aria-label="Cancel"
                  >
                    <X className="size-3.5" />
                  </Button>
                </Inline>
              </div>
            ) : (
              <div
                key={opt.id}
                className="flex items-center justify-between px-3 py-2 bg-card hover:bg-muted/40 transition-colors border border-border rounded-md text-sm"
              >
                <Inline gap={2} align="center">
                  {opt.swatchHex && (
                    <span
                      className="size-4 rounded-full border border-border shrink-0"
                      style={{ backgroundColor: opt.swatchHex }}
                    />
                  )}
                  <span className="font-medium text-foreground">{opt.label}</span>
                  <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {opt.slug}
                  </span>
                </Inline>

                {readOnly ? (
                  <Tooltip content={strings.permissions.editAttributeRequired}>
                    <span className="inline-flex">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Delete option ${opt.label}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </span>
                  </Tooltip>
                ) : (
                  <Inline gap={1}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => startEdit(opt)}
                      aria-label={`Edit option ${opt.label}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => handleDeleteOption(opt.id)}
                      aria-label={`Delete option ${opt.label}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </Inline>
                )}
              </div>
            ),
          )
        )}
      </div>

      <Divider />
    </div>
  );
};
