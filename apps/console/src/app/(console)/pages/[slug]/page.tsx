import React from 'react';
import Link from 'next/link';
import { Alert, Button, Card, Stack } from '@timmbr/ui';
import { ArrowLeft } from 'lucide-react';
import { pageApi } from '../api';
import { PageEditorView } from '../components/PageEditorView';
import { strings } from '../strings';
import type { CmsPage } from '../types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const page = await pageApi.getPageBySlug(decodeURIComponent(slug));
    return {
      title: strings.metadata.editTitle(page.title),
      description: strings.metadata.description,
    };
  } catch {
    return {
      title: strings.metadata.title,
      description: strings.metadata.description,
    };
  }
}

export default async function EditCmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let page: CmsPage | null = null;
  let errorMessage: string = strings.error.loadFailed;

  try {
    page = await pageApi.getPageBySlug(decodeURIComponent(slug));
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : strings.error.loadFailed;
  }

  if (!page) {
    return (
      <Card variant="outline" className="p-6 max-w-xl mx-auto mt-8">
        <Stack gap={4}>
          <Alert variant="destructive" title={strings.error.loadFailed}>
            {errorMessage}
          </Alert>
          <div>
            <Button asChild variant="outline" size="sm">
              <Link href="/pages">
                <ArrowLeft className="size-3.5 mr-1.5" />
                {strings.editor.backToPages}
              </Link>
            </Button>
          </div>
        </Stack>
      </Card>
    );
  }

  return <PageEditorView mode="edit" initialPage={page} />;
}
