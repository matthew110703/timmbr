'use client';

import React, { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Textarea,
} from '@timmbr/ui';
import { strings } from '../strings';
import type { ApproveCancellationInput, CancelOrderInput } from '../types';

export interface CancelOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasManufacturingStarted: boolean;
  isSubmitting: boolean;
  onSubmit: (values: CancelOrderInput) => Promise<void>;
}

export const CancelOrderDialog: React.FC<CancelOrderDialogProps> = ({
  open,
  onOpenChange,
  hasManufacturingStarted,
  isSubmitting,
  onSubmit,
}) => {
  const [reason, setReason] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setReason('');
      setInternalNotes('');
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) return;
    await onSubmit({
      reason: trimmedReason,
      internalNotes: internalNotes.trim() || undefined,
      requestApproval: hasManufacturingStarted ? true : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{strings.dialogs.cancelOrderTitle}</DialogTitle>
          <DialogDescription>{strings.dialogs.cancelOrderDescription}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            {hasManufacturingStarted && (
              <Alert variant="warning" title={strings.dialogs.cancelManufacturingWarning} />
            )}

            <FormField label={strings.dialogs.cancelReasonLabel}>
              <Textarea
                rows={3}
                placeholder={strings.dialogs.cancelReasonPlaceholder}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </FormField>

            <FormField label={strings.dialogs.cancelInternalNotesLabel}>
              <Textarea
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                disabled={isSubmitting}
              />
            </FormField>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              {strings.dialogs.cancel}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              loading={isSubmitting}
              disabled={isSubmitting || !reason.trim()}
            >
              {isSubmitting
                ? strings.dialogs.cancelling
                : hasManufacturingStarted
                  ? strings.dialogs.cancelRequestConfirm
                  : strings.dialogs.cancelConfirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export interface ApproveCancellationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onSubmit: (values: ApproveCancellationInput) => Promise<void>;
}

export const ApproveCancellationDialog: React.FC<ApproveCancellationDialogProps> = ({
  open,
  onOpenChange,
  isSubmitting,
  onSubmit,
}) => {
  const [resolutionNotes, setResolutionNotes] = useState('');

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setResolutionNotes('');
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      resolutionNotes: resolutionNotes.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{strings.dialogs.approveCancelTitle}</DialogTitle>
          <DialogDescription>{strings.dialogs.approveCancelDescription}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <FormField label={strings.dialogs.resolutionNotesLabel}>
              <Textarea
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                disabled={isSubmitting}
              />
            </FormField>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              {strings.dialogs.cancel}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              {isSubmitting ? strings.dialogs.approving : strings.dialogs.approveConfirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
