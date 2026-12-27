'use client';

import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Select,
  Text,
  Textarea,
} from '@timmbr/ui';
import { strings } from '../strings';
import type { ReviewModerationCommand } from '../lib/moderationActions';

/** timmbr-core caps moderation reasons at 500 characters. */
const REASON_MAX = 500;
const OTHER = '__other';

const copy = strings.dialogs;

export interface ModerationActionDialogProps {
  command: ReviewModerationCommand | null;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onConfirm: (reason?: string) => Promise<void>;
}

/**
 * Confirms a moderation decision. Rejecting or hiding asks for a reason (a
 * preset, optionally with detail) because the customer is shown it.
 */
export const ModerationActionDialog: React.FC<ModerationActionDialogProps> = ({
  command,
  onOpenChange,
  isSubmitting,
  onConfirm,
}) => {
  // Fresh state per command: the parent keys this dialog by command.
  const [preset, setPreset] = useState<string>('');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!command) return null;
  const text = copy[command.kind];
  const needsReason = command.requiresReason;

  const reason = () => {
    const note = detail.trim();
    if (!preset || preset === OTHER) return note;
    return note ? `${preset}: ${note}` : preset;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = reason().slice(0, REASON_MAX);
    if (needsReason && !value) {
      setError(copy.reasonRequired);
      return;
    }
    await onConfirm(value || undefined);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>{text.description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogBody className="space-y-4">
            {needsReason ? (
              <FormField label={copy.presetLabel} required>
                <Select
                  aria-label={copy.presetLabel}
                  placeholder={copy.presetPlaceholder}
                  options={[
                    ...copy.presets.map((p) => ({ value: p, label: p })),
                    { value: OTHER, label: copy.presetOther },
                  ]}
                  value={preset}
                  onValueChange={(value) => {
                    setPreset(value);
                    setError(null);
                  }}
                />
              </FormField>
            ) : null}
            <FormField
              label={needsReason ? copy.reasonLabel : copy.reasonLabelOptional}
              helperText={needsReason ? copy.reasonHelp : undefined}
              error={error ?? undefined}
            >
              <Textarea
                rows={3}
                maxLength={REASON_MAX}
                placeholder={copy.reasonPlaceholder}
                value={detail}
                onChange={(e) => {
                  setDetail(e.target.value);
                  setError(null);
                }}
              />
            </FormField>
            <Text variant="body-3" foreground="subtle" className="text-right tabular-nums">
              {copy.reasonCount(detail.length, REASON_MAX)}
            </Text>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {copy.cancel}
            </Button>
            <Button
              type="submit"
              variant={command.destructive ? 'destructive' : 'default'}
              loading={isSubmitting}
            >
              {text.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
