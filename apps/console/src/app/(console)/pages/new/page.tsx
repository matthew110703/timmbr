import React from 'react';
import { PageEditorView } from '../components/PageEditorView';
import { strings } from '../strings';

export const metadata = {
  title: strings.metadata.newTitle,
  description: strings.metadata.description,
};

export default function NewCmsPage() {
  return <PageEditorView mode="create" />;
}
