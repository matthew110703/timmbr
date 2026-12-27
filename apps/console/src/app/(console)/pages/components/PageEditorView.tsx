'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  FormField,
  Inline,
  Input,
  Stack,
  Switch,
  Text,
  Textarea,
  toast,
} from '@timmbr/ui';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components';
import { ApiError } from '@/lib/api';
import { pageApi } from '../api';
import { strings } from '../strings';
import type { CmsPage, PageSectionPayload } from '../types';

interface EditableSection {
  key: string;
  type: string;
  jsonText: string;
}

function toEditableSections(sections: PageSectionPayload[]): EditableSection[] {
  return sections.map((s, idx) => {
    const { type, ...rest } = s;
    return {
      key: `${type}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      jsonText: JSON.stringify(rest, null, 2),
    };
  });
}

export interface PageEditorViewProps {
  mode: 'create' | 'edit';
  initialPage?: CmsPage;
}

export const PageEditorView: React.FC<PageEditorViewProps> = ({ mode, initialPage }) => {
  const router = useRouter();
  const [slug, setSlug] = useState(initialPage?.slug ?? '');
  const [title, setTitle] = useState(initialPage?.title ?? '');
  const [description, setDescription] = useState(initialPage?.description ?? '');
  const [isActive, setIsActive] = useState(initialPage?.isActive ?? true);
  const [sections, setSections] = useState<EditableSection[]>(() =>
    initialPage?.sections ? toEditableSections(initialPage.sections) : [],
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${prev.length}`,
        type: '',
        jsonText: '{}',
      },
    ]);
  };

  const removeSection = (index: number) => {
    setSections((prev) => prev.filter((_, i) => i !== index));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    setSections((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateSectionField = (index: number, patch: Partial<EditableSection>) => {
    setSections((prev) => prev.map((sec, i) => (i === index ? { ...sec, ...patch } : sec)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const normalizedSlug = slug.trim().toLowerCase();
    if (mode === 'create' && !/^[a-z0-9-]+$/.test(normalizedSlug)) {
      setFormError(strings.validation.slugInvalid);
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError(strings.validation.titleRequired);
      return;
    }

    const seenTypes = new Set<string>();
    const parsedSections: PageSectionPayload[] = [];

    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i];
      const secType = sec.type.trim();
      if (!secType || !/^[a-z0-9_-]+$/i.test(secType)) {
        setFormError(strings.validation.sectionTypeInvalid);
        return;
      }
      const lower = secType.toLowerCase();
      if (seenTypes.has(lower)) {
        setFormError(strings.validation.duplicateSectionType(secType));
        return;
      }
      seenTypes.add(lower);

      let parsedData: unknown;
      try {
        parsedData = sec.jsonText.trim() ? JSON.parse(sec.jsonText) : {};
      } catch {
        setFormError(strings.validation.invalidJson(i));
        return;
      }

      if (typeof parsedData !== 'object' || parsedData === null || Array.isArray(parsedData)) {
        setFormError(strings.validation.invalidJson(i));
        return;
      }

      parsedSections.push({
        ...(parsedData as Record<string, unknown>),
        type: secType,
      });
    }

    setIsSaving(true);
    try {
      if (mode === 'create') {
        const created = await pageApi.createPage({
          slug: normalizedSlug,
          title: trimmedTitle,
          description: description.trim() || undefined,
          isActive,
          sections: parsedSections,
        });
        toast.success(strings.toasts.createSuccess);
        router.replace(`/pages/${encodeURIComponent(created.slug)}`);
      } else {
        const updated = await pageApi.upsertPage(initialPage!.slug, {
          title: trimmedTitle,
          description: description.trim(),
          isActive,
          sections: parsedSections,
        });
        setSections(toEditableSections(updated.sections));
        toast.success(strings.toasts.updateSuccess);
        router.refresh();
      }
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.error;
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialPage) return;
    try {
      await pageApi.deletePage(initialPage.slug);
      toast.success(strings.toasts.deleteSuccess);
      router.replace('/pages');
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error ? err.message : strings.toasts.error;
      toast.error(msg);
      throw err;
    }
  };

  return (
    <div className="h-full overflow-y-auto pr-1">
      <form onSubmit={handleSave}>
        <Stack gap={5} className="pb-8">
          <PageHeader
            breadcrumbs={
              <Link
                href="/pages"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                {strings.editor.backToPages}
              </Link>
            }
            title={mode === 'create' ? strings.editor.createTitle : initialPage?.title || slug}
            description={
              mode === 'edit' && initialPage
                ? strings.editor.editSubtitle(initialPage.slug)
                : undefined
            }
            action={
              <Inline gap={2} align="center">
                {mode === 'edit' && initialPage && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    leftIcon={<Trash2 className="size-3.5" />}
                    onClick={() => setDeleteOpen(true)}
                  >
                    {strings.editor.deletePage}
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isSaving}
                  loadingText={strings.editor.saving}
                  leftIcon={<Save className="size-3.5" />}
                >
                  {mode === 'create' ? strings.editor.saveCreate : strings.editor.saveUpdate}
                </Button>
              </Inline>
            }
          />

          {formError && (
            <Alert
              variant="destructive"
              title={formError}
              dismissible
              onClose={() => setFormError(null)}
            />
          )}

          {/* Page Metadata */}
          <Card variant="outline" className="p-5">
            <Stack gap={4}>
              <Text variant="body-1" weight="semibold">
                {strings.editor.metadataTitle}
              </Text>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label={strings.editor.slugLabel}>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder={strings.editor.slugPlaceholder}
                    disabled={mode === 'edit' || isSaving}
                    required
                  />
                </FormField>

                <FormField label={strings.editor.titleLabel}>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={strings.editor.titlePlaceholder}
                    disabled={isSaving}
                    required
                  />
                </FormField>
              </div>

              <FormField label={strings.editor.descriptionLabel}>
                <Textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={strings.editor.descriptionPlaceholder}
                  disabled={isSaving}
                />
              </FormField>

              <div className="flex items-center gap-3 pt-1">
                <Switch checked={isActive} onCheckedChange={setIsActive} disabled={isSaving} />
                <Text variant="body-2">{strings.editor.isActiveLabel}</Text>
              </div>
            </Stack>
          </Card>

          {/* Sections */}
          <Card variant="outline" className="p-5">
            <Stack gap={4}>
              <Inline justify="between" align="center" wrap gap={2}>
                <Stack gap={0.5}>
                  <Text variant="body-1" weight="semibold">
                    {strings.editor.sectionsTitle}
                  </Text>
                  <Text variant="caption" foreground="muted">
                    {strings.editor.sectionsHint}
                  </Text>
                </Stack>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Plus className="size-3.5" />}
                  onClick={addSection}
                >
                  {strings.editor.addSection}
                </Button>
              </Inline>

              {sections.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-border rounded-lg text-sm text-muted-foreground">
                  {strings.editor.noSections}
                </div>
              ) : (
                <Stack gap={4}>
                  {sections.map((section, index) => (
                    <Card key={section.key} variant="subtle" className="p-4 border border-border">
                      <Stack gap={3}>
                        <Inline justify="between" align="end" wrap gap={2}>
                          <div className="flex-1 min-w-[200px] max-w-sm">
                            <FormField label={strings.editor.sectionTypeLabel}>
                              <Input
                                value={section.type}
                                onChange={(e) =>
                                  updateSectionField(index, {
                                    type: e.target.value,
                                  })
                                }
                                placeholder={strings.editor.sectionTypePlaceholder}
                                disabled={isSaving}
                              />
                            </FormField>
                          </div>

                          <Inline gap={1.5}>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={strings.editor.moveUp}
                              disabled={index === 0 || isSaving}
                              onClick={() => moveSection(index, -1)}
                            >
                              <ArrowUp className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={strings.editor.moveDown}
                              disabled={index === sections.length - 1 || isSaving}
                              onClick={() => moveSection(index, 1)}
                            >
                              <ArrowDown className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label={strings.editor.removeSection}
                              disabled={isSaving}
                              onClick={() => removeSection(index)}
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </Inline>
                        </Inline>

                        <FormField label={strings.editor.sectionJsonLabel}>
                          <Textarea
                            rows={6}
                            className="font-mono text-xs"
                            value={section.jsonText}
                            onChange={(e) =>
                              updateSectionField(index, {
                                jsonText: e.target.value,
                              })
                            }
                            disabled={isSaving}
                          />
                        </FormField>
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          </Card>
        </Stack>
      </form>

      {mode === 'edit' && initialPage && (
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          tone="destructive"
          icon={<Trash2 className="size-5" />}
          title={strings.delete.title}
          description={strings.delete.description(initialPage.title, initialPage.slug)}
          confirmLabel={strings.delete.confirm}
          cancelLabel={strings.delete.cancel}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
