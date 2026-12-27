export const strings = {
  metadata: {
    title: 'CMS Pages — Timmbr Console',
    description: 'Manage storefront CMS pages and structured JSON sections.',
    newTitle: 'New CMS Page — Timmbr Console',
    editTitle: (title: string) => `${title} — CMS Pages — Timmbr Console`,
  },
  header: {
    title: 'CMS Pages',
    subtitle: 'Create and maintain storefront pages and section payloads.',
    newPage: 'New Page',
  },
  table: {
    title: 'Title',
    slug: 'Slug',
    status: 'Status',
    sections: 'Sections',
    updatedAt: 'Last Updated',
    actions: 'Actions',
    active: 'Active',
    inactive: 'Inactive',
    emptyTitle: 'No CMS Pages',
    empty: 'Create your first CMS page to manage storefront content sections.',
  },
  editor: {
    backToPages: 'Back to pages',
    createTitle: 'Create CMS Page',
    editSubtitle: (slug: string) => `Slug: /${slug}`,
    metadataTitle: 'Page Details',
    slugLabel: 'Slug (lowercase letters, numbers, hyphens)',
    slugPlaceholder: 'e.g. home or about-us',
    titleLabel: 'Page Title',
    titlePlaceholder: 'e.g. Home Page',
    descriptionLabel: 'Description (optional)',
    descriptionPlaceholder: 'Short summary or SEO description...',
    isActiveLabel: 'Page is active (visible on storefront)',
    sectionsTitle: 'Page Sections',
    sectionsHint:
      'Each section requires a unique type identifier (alphanumeric, hyphens, underscores) and a valid JSON object payload.',
    addSection: 'Add Section',
    sectionTypeLabel: 'Section Type',
    sectionTypePlaceholder: 'e.g. hero_banner',
    sectionJsonLabel: 'Section Data (JSON Object)',
    moveUp: 'Move up',
    moveDown: 'Move down',
    removeSection: 'Remove',
    noSections: 'No sections added yet.',
    saveCreate: 'Create Page',
    saveUpdate: 'Save Changes',
    saving: 'Saving...',
    deletePage: 'Delete Page',
  },
  delete: {
    title: 'Delete CMS Page',
    description: (title: string, slug: string) =>
      `Are you sure you want to delete "${title}" (/${slug})? This action cannot be undone.`,
    confirm: 'Delete Page',
    cancel: 'Cancel',
  },
  validation: {
    slugInvalid: 'Slug is required and must contain only lowercase letters, numbers, and hyphens.',
    titleRequired: 'Title is required.',
    sectionTypeInvalid:
      'Every section must have a valid non-empty type (letters, numbers, - or _).',
    duplicateSectionType: (type: string) =>
      `Duplicate section type "${type}". Section types must be unique per page.`,
    invalidJson: (index: number) =>
      `Section #${index + 1} has invalid JSON. Expected a JSON object.`,
  },
  toasts: {
    createSuccess: 'CMS page created.',
    updateSuccess: 'CMS page saved.',
    deleteSuccess: 'CMS page deleted.',
    error: 'Operation failed. Please try again.',
  },
  error: {
    loadFailed: 'Unable to load CMS page.',
  },
} as const;
