'use client';

import React, { useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Select,
  Textarea,
} from '@timmbr/ui';
import { strings } from '../strings';
import type { CreateCustomerUpdateInput, CustomerUpdateCategory } from '../types';

const CATEGORY_OPTIONS: { value: CustomerUpdateCategory; label: string }[] = [
  { value: 'PREDEFINED_UPDATE', label: 'Predefined Update' },
  { value: 'CUSTOM_MESSAGE', label: 'Custom Message' },
  { value: 'MANUFACTURING_UPDATE', label: 'Manufacturing Update' },
  { value: 'DELAY_NOTIFICATION', label: 'Delay Notification' },
  { value: 'DELIVERY_COORDINATION', label: 'Delivery Coordination' },
];

const TEMPLATE_OPTIONS: { value: string; label: string; text: string }[] = [
  {
    value: 'MANUFACTURING_STARTED',
    label: 'Manufacturing Started',
    text: 'Manufacturing has started on your order.',
  },
  {
    value: 'IN_PRODUCTION',
    label: 'In Production',
    text: 'Your furniture is currently being manufactured.',
  },
  {
    value: 'PRODUCTION_DELAY',
    label: 'Production Delay',
    text: 'There is a slight delay in production. We appreciate your patience.',
  },
  {
    value: 'QUALITY_CHECK_PASSED',
    label: 'Quality Check Passed',
    text: 'Your furniture has passed quality inspection.',
  },
  {
    value: 'DELIVERY_COORDINATION',
    label: 'Delivery Coordination',
    text: 'We would like to coordinate your delivery.',
  },
];

export interface CustomerUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onSubmit: (values: CreateCustomerUpdateInput) => Promise<void>;
}

export const CustomerUpdateDialog: React.FC<CustomerUpdateDialogProps> = ({
  open,
  onOpenChange,
  isSubmitting,
  onSubmit,
}) => {
  const [category, setCategory] = useState<CustomerUpdateCategory>('PREDEFINED_UPDATE');
  const [templateKey, setTemplateKey] = useState<string>(TEMPLATE_OPTIONS[0].value);
  const [message, setMessage] = useState<string>(TEMPLATE_OPTIONS[0].text);
  const [notifyCustomer, setNotifyCustomer] = useState<boolean>(true);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCategory('PREDEFINED_UPDATE');
      setTemplateKey(TEMPLATE_OPTIONS[0].value);
      setMessage(TEMPLATE_OPTIONS[0].text);
      setNotifyCustomer(true);
    }
    onOpenChange(nextOpen);
  };

  const handleCategoryChange = (nextCategory: CustomerUpdateCategory) => {
    setCategory(nextCategory);
    if (nextCategory === 'PREDEFINED_UPDATE') {
      const tpl = TEMPLATE_OPTIONS.find((t) => t.value === templateKey) ?? TEMPLATE_OPTIONS[0];
      setTemplateKey(tpl.value);
      setMessage(tpl.text);
    } else if (TEMPLATE_OPTIONS.some((t) => t.text === message)) {
      setMessage('');
    }
  };

  const handleTemplateChange = (nextKey: string) => {
    setTemplateKey(nextKey);
    const tpl = TEMPLATE_OPTIONS.find((t) => t.value === nextKey);
    if (tpl) setMessage(tpl.text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (category !== 'PREDEFINED_UPDATE' && !trimmed) return;
    await onSubmit({
      category,
      templateKey: category === 'PREDEFINED_UPDATE' ? templateKey : undefined,
      message: trimmed || undefined,
      notifyCustomer,
    });
  };

  const canSubmit = category === 'PREDEFINED_UPDATE' || message.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{strings.dialogs.customerUpdateTitle}</DialogTitle>
          <DialogDescription>{strings.dialogs.customerUpdateDescription}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <FormField label={strings.dialogs.updateCategory}>
              <Select
                options={CATEGORY_OPTIONS}
                value={category}
                onValueChange={(v) => handleCategoryChange(v as CustomerUpdateCategory)}
              />
            </FormField>

            {category === 'PREDEFINED_UPDATE' && (
              <FormField label={strings.dialogs.templatePreset}>
                <Select
                  options={TEMPLATE_OPTIONS.map((t) => ({
                    value: t.value,
                    label: t.label,
                  }))}
                  value={templateKey}
                  onValueChange={handleTemplateChange}
                />
              </FormField>
            )}

            <FormField label={strings.dialogs.customMessage}>
              <Textarea
                rows={3}
                placeholder={strings.dialogs.customMessagePlaceholder}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={isSubmitting}
              />
            </FormField>

            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <Checkbox
                checked={notifyCustomer}
                onCheckedChange={(checked) => setNotifyCustomer(checked === true)}
                disabled={isSubmitting}
              />
              <span>{strings.dialogs.notifyCustomerLabel}</span>
            </label>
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
            <Button type="submit" loading={isSubmitting} disabled={isSubmitting || !canSubmit}>
              {isSubmitting ? strings.dialogs.sendingUpdate : strings.dialogs.sendUpdateConfirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
